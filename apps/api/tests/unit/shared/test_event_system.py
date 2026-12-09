from datetime import UTC, datetime

import pytest

from salda.shared.adapters.event_bus import InMemoryEventBus
from salda.shared.adapters.event_codec import JsonEventCodec
from salda.shared.application.event_catalog import (
    EVENT_ROUTES,
    EVENT_TYPE_BY_CLASS,
    DeliveryMode,
    jetstream_stream_subjects,
    resolve_route,
)
from salda.shared.application.events import (
    EventBusPort,
    EventCodecPort,
    EventPublisherPort,
    EventSubscriberPort,
)
from salda.shared.domain.errors import InvalidInputError
from salda.shared.domain.events import (
    ChargePaidEvent,
    EventType,
    RoomUpdatedEvent,
    RoomUpdateReason,
)


def _publish_with_port(publisher: EventPublisherPort, event: ChargePaidEvent) -> None:
    publisher.publish(event)


def _subscribe_room_with_port(
    subscriber: EventSubscriberPort,
    room_id: str,
    received: list[RoomUpdatedEvent],
) -> None:
    subscriber.subscribe(RoomUpdatedEvent, received.append, routing_key=room_id)


def test_event_catalog_maps_every_event_type() -> None:
    assert set(EVENT_ROUTES.keys()) == set(EventType)
    assert set(EVENT_TYPE_BY_CLASS.values()) == set(EventType)
    assert jetstream_stream_subjects() == ["salda.payments.*"]


def test_json_event_codec_round_trip_and_routing() -> None:
    codec: EventCodecPort = JsonEventCodec()
    paid_at = datetime(2026, 5, 10, 18, 30, tzinfo=UTC)

    charge_event = ChargePaidEvent(
        charge_id="chg_abc123",
        external_id="ext_xyz987",
        paid_at=paid_at,
    )
    wire_charge = codec.encode(charge_event)
    assert wire_charge.event_type is EventType.CHARGE_PAID
    assert wire_charge.subject == "salda.payments.paid"
    assert wire_charge.dedup_id == "chg_abc123"
    assert resolve_route(charge_event).delivery is DeliveryMode.JETSTREAM_DURABLE
    assert codec.decode(wire_charge.payload) == charge_event

    room_event = RoomUpdatedEvent(
        room_id="SAL-AB12CD",
        reason=RoomUpdateReason.LEG_PAID,
        updated_at=paid_at,
    )
    wire_room = codec.encode(room_event)
    assert wire_room.event_type is EventType.ROOM_UPDATED
    assert wire_room.subject == "salda.rooms.SAL-AB12CD"
    assert wire_room.dedup_id is None
    assert resolve_route(room_event).delivery is DeliveryMode.CORE_REALTIME
    assert codec.decode(wire_room.payload) == room_event


def test_json_event_codec_rejects_malformed_envelopes() -> None:
    codec = JsonEventCodec()

    with pytest.raises(InvalidInputError):
        codec.decode(b"not-json")

    with pytest.raises(InvalidInputError):
        codec.decode(b'{"schema_version":99,"event_type":"payments.charge.paid","data":{}}')

    with pytest.raises(InvalidInputError):
        codec.decode(b'{"schema_version":1,"event_type":"unknown.event","data":{}}')

    with pytest.raises(InvalidInputError):
        codec.decode(
            b'{"schema_version":1,"event_type":"rooms.room.updated",'
            b'"data":{"room_id":"SAL-123456","reason":"bad","updated_at":"2026-05-10T00:00:00Z"}}'
        )


def test_typed_event_ports_isolate_routing_keys_and_unsubscribe() -> None:
    bus: EventBusPort = InMemoryEventBus()
    paid_events: list[ChargePaidEvent] = []
    room_a_events: list[RoomUpdatedEvent] = []
    room_b_events: list[RoomUpdatedEvent] = []

    unsub_paid = bus.subscribe(ChargePaidEvent, paid_events.append)
    _subscribe_room_with_port(bus, "SAL-AAAAAA", room_a_events)
    _subscribe_room_with_port(bus, "SAL-BBBBBB", room_b_events)

    now = datetime.now(UTC)
    _publish_with_port(
        bus,
        ChargePaidEvent(charge_id="chg_1", external_id="ext_1", paid_at=now),
    )
    bus.publish(
        RoomUpdatedEvent(
            room_id="SAL-AAAAAA",
            reason=RoomUpdateReason.CHARGE_ATTACHED,
            updated_at=now,
        )
    )

    assert len(paid_events) == 1
    assert len(room_a_events) == 1
    assert room_a_events[0].reason is RoomUpdateReason.CHARGE_ATTACHED
    assert room_b_events == []

    unsub_paid()
    bus.publish(ChargePaidEvent(charge_id="chg_2", external_id="ext_2", paid_at=now))
    assert len(paid_events) == 1
