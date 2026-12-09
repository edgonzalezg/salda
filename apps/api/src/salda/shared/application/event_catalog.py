from dataclasses import dataclass
from enum import StrEnum
from typing import assert_never

from salda.shared.domain.events import (
    ChargePaidEvent,
    DomainEvent,
    EventType,
    RoomUpdatedEvent,
)


class DeliveryMode(StrEnum):
    JETSTREAM_DURABLE = "jetstream_durable"
    CORE_REALTIME = "core_realtime"


@dataclass(frozen=True, slots=True)
class EventRoute:
    event_type: EventType
    subject: str
    delivery: DeliveryMode
    durable_consumer: str | None = None
    stream_subjects: tuple[str, ...] = ()
    wildcard_subject: str | None = None


EVENT_ROUTES: dict[EventType, EventRoute] = {
    EventType.CHARGE_PAID: EventRoute(
        event_type=EventType.CHARGE_PAID,
        subject="salda.payments.paid",
        delivery=DeliveryMode.JETSTREAM_DURABLE,
        durable_consumer="salda-rooms-reconciler",
        stream_subjects=("salda.payments.*",),
    ),
    EventType.ROOM_UPDATED: EventRoute(
        event_type=EventType.ROOM_UPDATED,
        subject="salda.rooms",
        delivery=DeliveryMode.CORE_REALTIME,
        wildcard_subject="salda.rooms.*",
    ),
}

EVENT_TYPE_BY_CLASS: dict[type[DomainEvent], EventType] = {
    ChargePaidEvent: EventType.CHARGE_PAID,
    RoomUpdatedEvent: EventType.ROOM_UPDATED,
}


def resolve_event_type(event: DomainEvent) -> EventType:
    match event:
        case ChargePaidEvent():
            return EventType.CHARGE_PAID
        case RoomUpdatedEvent():
            return EventType.ROOM_UPDATED
        case _:
            assert_never(event)


def resolve_event_type_for_class[E: DomainEvent](event_cls: type[E]) -> EventType:
    return EVENT_TYPE_BY_CLASS[event_cls]


def resolve_route(event: DomainEvent) -> EventRoute:
    return EVENT_ROUTES[resolve_event_type(event)]


def resolve_routing_key(event: DomainEvent) -> str | None:
    match event:
        case ChargePaidEvent():
            return None
        case RoomUpdatedEvent(room_id=room_id):
            return room_id
        case _:
            assert_never(event)


def resolve_dedup_id(event: DomainEvent) -> str | None:
    match event:
        case ChargePaidEvent(charge_id=charge_id):
            return charge_id
        case RoomUpdatedEvent():
            return None
        case _:
            assert_never(event)


def resolve_subject(event: DomainEvent) -> str:
    route = resolve_route(event)
    routing_key = resolve_routing_key(event)
    if routing_key is None:
        return route.subject
    return f"{route.subject}.{routing_key}"


def jetstream_stream_subjects() -> list[str]:
    subjects: list[str] = []
    for route in EVENT_ROUTES.values():
        if route.delivery is DeliveryMode.JETSTREAM_DURABLE:
            subjects.extend(route.stream_subjects or (route.subject,))
    return subjects


def durable_event_routes() -> tuple[EventRoute, ...]:
    return tuple(
        route for route in EVENT_ROUTES.values() if route.delivery is DeliveryMode.JETSTREAM_DURABLE
    )


def realtime_event_routes() -> tuple[EventRoute, ...]:
    return tuple(
        route for route in EVENT_ROUTES.values() if route.delivery is DeliveryMode.CORE_REALTIME
    )
