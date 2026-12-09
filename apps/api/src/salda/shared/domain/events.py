from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum


class EventType(StrEnum):
    CHARGE_PAID = "payments.charge.paid"
    ROOM_UPDATED = "rooms.room.updated"


class RoomUpdateReason(StrEnum):
    CHARGE_ATTACHED = "charge_attached"
    LEG_PAID = "leg_paid"


@dataclass(frozen=True, slots=True)
class ChargePaidEvent:
    charge_id: str
    external_id: str
    paid_at: datetime


@dataclass(frozen=True, slots=True)
class RoomUpdatedEvent:
    room_id: str
    reason: RoomUpdateReason
    updated_at: datetime


type DomainEvent = ChargePaidEvent | RoomUpdatedEvent
