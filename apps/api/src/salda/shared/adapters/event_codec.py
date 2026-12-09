import json
from collections.abc import Mapping
from datetime import datetime
from typing import assert_never, override

from salda.shared.application.event_catalog import (
    resolve_dedup_id,
    resolve_event_type,
    resolve_subject,
)
from salda.shared.application.events import EventCodecPort, WireEvent
from salda.shared.domain.errors import InvalidInputError
from salda.shared.domain.events import (
    ChargePaidEvent,
    DomainEvent,
    EventType,
    RoomUpdatedEvent,
    RoomUpdateReason,
)

_SCHEMA_VERSION = 1


def _require_str(data: Mapping[str, object], key: str) -> str:
    value = data.get(key)
    if not isinstance(value, str) or not value:
        raise InvalidInputError(
            "invalid_event_payload", f"Event payload field '{key}' must be a non-empty string"
        )
    return value


def _require_datetime(data: Mapping[str, object], key: str) -> datetime:
    raw = _require_str(data, key)
    try:
        return datetime.fromisoformat(raw)
    except ValueError as error:
        raise InvalidInputError(
            "invalid_event_payload", f"Event payload field '{key}' must be an ISO-8601 timestamp"
        ) from error


class JsonEventCodec(EventCodecPort):
    """Versioned JSON envelope codec mapping domain events to wire payloads."""

    @override
    def encode(self, event: DomainEvent) -> WireEvent:
        event_type = resolve_event_type(event)
        data: dict[str, object]
        match event:
            case ChargePaidEvent():
                data = {
                    "charge_id": event.charge_id,
                    "external_id": event.external_id,
                    "paid_at": event.paid_at.isoformat(),
                }
            case RoomUpdatedEvent():
                data = {
                    "room_id": event.room_id,
                    "reason": event.reason.value,
                    "updated_at": event.updated_at.isoformat(),
                }
            case _:
                assert_never(event)

        envelope = {
            "schema_version": _SCHEMA_VERSION,
            "event_type": event_type.value,
            "data": data,
        }
        return WireEvent(
            event_type=event_type,
            subject=resolve_subject(event),
            payload=json.dumps(envelope, separators=(",", ":")).encode("utf-8"),
            dedup_id=resolve_dedup_id(event),
        )

    @override
    def decode(self, payload: bytes) -> DomainEvent:
        try:
            raw = json.loads(payload.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            raise InvalidInputError(
                "invalid_event_envelope", "Wire event payload must be valid UTF-8 JSON"
            ) from error
        if not isinstance(raw, dict):
            raise InvalidInputError("invalid_event_envelope", "Wire event must be a JSON object")
        if raw.get("schema_version") != _SCHEMA_VERSION:
            raise InvalidInputError("unsupported_event_schema", "Unsupported event schema version")

        raw_type = raw.get("event_type")
        if not isinstance(raw_type, str):
            raise InvalidInputError("invalid_event_type", "Wire event is missing event_type")
        try:
            event_type = EventType(raw_type)
        except ValueError as error:
            raise InvalidInputError(
                "unknown_event_type", f"Unknown domain event type: {raw_type}"
            ) from error

        raw_data = raw.get("data")
        if not isinstance(raw_data, dict):
            raise InvalidInputError("invalid_event_data", "Wire event data must be a JSON object")

        match event_type:
            case EventType.CHARGE_PAID:
                return ChargePaidEvent(
                    charge_id=_require_str(raw_data, "charge_id"),
                    external_id=_require_str(raw_data, "external_id"),
                    paid_at=_require_datetime(raw_data, "paid_at"),
                )
            case EventType.ROOM_UPDATED:
                raw_reason = _require_str(raw_data, "reason")
                try:
                    reason = RoomUpdateReason(raw_reason)
                except ValueError as error:
                    raise InvalidInputError(
                        "invalid_room_update_reason", f"Invalid room update reason: {raw_reason}"
                    ) from error
                return RoomUpdatedEvent(
                    room_id=_require_str(raw_data, "room_id"),
                    reason=reason,
                    updated_at=_require_datetime(raw_data, "updated_at"),
                )
            case _:
                assert_never(event_type)
