import re
import secrets
from collections.abc import Sequence
from datetime import UTC, datetime

from salda.modules.rooms.application.ports.repository import RoomRepositoryPort
from salda.modules.rooms.domain.room import (
    ClearingRoom,
    NewRoomLeg,
    RoomLeg,
    RoomLegStatus,
)
from salda.shared.application.events import EventPublisherPort
from salda.shared.domain.errors import ConflictError, InvalidInputError, NotFoundError
from salda.shared.domain.events import ChargePaidEvent, RoomUpdatedEvent, RoomUpdateReason

_ROOM_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
_ROOM_ID_RE = re.compile(r"^SAL-[A-Z0-9]{6}$")


def _generate_room_id() -> str:
    suffix = "".join(secrets.choice(_ROOM_ID_ALPHABET) for _ in range(6))
    return f"SAL-{suffix}"


def _validate_room_id(room_id: str) -> str:
    cleaned = room_id.strip()
    if not _ROOM_ID_RE.fullmatch(cleaned):
        raise InvalidInputError(
            "invalid_room_id",
            "Room ID must match SAL-XXXXXX with 6 uppercase alphanumeric characters",
        )
    return cleaned


def _sanitize_phone_masked(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    digits = "".join(ch for ch in cleaned if ch.isdigit())
    if len(digits) > 4:
        return f"••••••{digits[-4:]}"
    return cleaned


class RoomUseCases:
    """Manages multi-party clearing rooms and reacts to paid charge events."""

    def __init__(
        self,
        repository: RoomRepositoryPort,
        event_publisher: EventPublisherPort | None = None,
    ) -> None:
        self._repository = repository
        self._event_publisher = event_publisher

    def create_room(
        self,
        *,
        title: str,
        category: str,
        mode: str,
        original_cents: int,
        residual_cents: int,
        saved_cents: int,
        reduction_ratio: float,
        legs: Sequence[NewRoomLeg],
    ) -> ClearingRoom:
        clean_title = title.strip()
        if not clean_title:
            raise InvalidInputError("invalid_title", "Room title must not be empty")
        clean_category = category.strip()
        if not clean_category:
            raise InvalidInputError("invalid_category", "Room category must not be empty")
        clean_mode = mode.strip()
        if not clean_mode:
            raise InvalidInputError("invalid_mode", "Room mode must not be empty")
        if not legs:
            raise InvalidInputError("empty_legs", "Clearing room requires at least one leg")
        if original_cents <= 0 or residual_cents <= 0 or saved_cents < 0:
            raise InvalidInputError(
                "invalid_totals", "Room totals must have positive original and residual amounts"
            )
        if not 0.0 <= reduction_ratio <= 1.0:
            raise InvalidInputError(
                "invalid_reduction_ratio", "Reduction ratio must be between 0.0 and 1.0"
            )

        room_legs: list[RoomLeg] = []
        for idx, item in enumerate(legs, start=1):
            debtor = item.debtor.strip()
            creditor = item.creditor.strip()
            if not debtor or not creditor or debtor == creditor:
                raise InvalidInputError(
                    "invalid_leg_participants",
                    "Each leg requires two distinct non-empty participants",
                )
            if item.amount_cents <= 0:
                raise InvalidInputError("invalid_amount", "Leg amounts must be positive")
            room_legs.append(
                RoomLeg(
                    leg_id=f"leg_{idx}",
                    debtor=debtor,
                    creditor=creditor,
                    amount_cents=item.amount_cents,
                )
            )

        room_id = _generate_room_id()
        while self._repository.get(room_id) is not None:
            room_id = _generate_room_id()

        room = ClearingRoom(
            room_id=room_id,
            title=clean_title,
            category=clean_category,
            mode=clean_mode,
            original_cents=original_cents,
            residual_cents=residual_cents,
            saved_cents=saved_cents,
            reduction_ratio=round(reduction_ratio, 4),
            created_at=datetime.now(UTC),
            legs=tuple(room_legs),
        )
        self._repository.save(room)
        return room

    def get_room(self, room_id: str) -> ClearingRoom:
        clean_id = _validate_room_id(room_id)
        room = self._repository.get(clean_id)
        if room is None:
            raise NotFoundError("room_not_found", "Clearing room not found")
        return room

    def list_rooms(self, limit: int = 25) -> list[ClearingRoom]:
        return self._repository.list_recent(limit=limit)

    def attach_charge(
        self,
        *,
        room_id: str,
        leg_id: str,
        charge_id: str,
        channel: str,
        external_id: str,
        qr_string: str | None = None,
        payment_url: str | None = None,
        phone_masked: str | None = None,
    ) -> ClearingRoom:
        room = self.get_room(room_id)
        clean_leg_id = leg_id.strip()
        clean_charge_id = charge_id.strip()
        clean_channel = channel.strip()
        clean_external_id = external_id.strip()
        if not clean_charge_id or not clean_channel or not clean_external_id:
            raise InvalidInputError(
                "invalid_charge_metadata",
                "charge_id, channel, and external_id must be non-empty",
            )

        target_leg = next((leg for leg in room.legs if leg.leg_id == clean_leg_id), None)
        if target_leg is None:
            raise NotFoundError("leg_not_found", "Clearing room leg not found")
        if target_leg.status is RoomLegStatus.PAID:
            raise ConflictError("leg_already_paid", "Cannot attach a charge to a paid leg")

        existing = self._repository.find_by_charge_id(clean_charge_id)
        if existing is not None and (
            existing.room_id != room.room_id
            or any(
                leg.charge_id == clean_charge_id and leg.leg_id != clean_leg_id
                for leg in existing.legs
            )
        ):
            raise ConflictError(
                "charge_already_attached",
                "Charge is already attached to another clearing room leg",
            )

        updated = room.with_leg_charge(
            clean_leg_id,
            charge_id=clean_charge_id,
            channel=clean_channel,
            external_id=clean_external_id,
            qr_string=qr_string,
            payment_url=payment_url,
            phone_masked=_sanitize_phone_masked(phone_masked),
        )
        self._repository.save(updated)
        if self._event_publisher is not None:
            self._event_publisher.publish(
                RoomUpdatedEvent(
                    room_id=updated.room_id,
                    reason=RoomUpdateReason.CHARGE_ATTACHED,
                    updated_at=datetime.now(UTC),
                )
            )
        return updated

    def on_charge_paid(self, event: ChargePaidEvent) -> None:
        room = self._repository.find_by_charge_id(event.charge_id)
        if room is None:
            return
        updated = room.with_charge_paid(event.charge_id, event.paid_at)
        if updated is not room:
            self._repository.save(updated)
            if self._event_publisher is not None:
                self._event_publisher.publish(
                    RoomUpdatedEvent(
                        room_id=updated.room_id,
                        reason=RoomUpdateReason.LEG_PAID,
                        updated_at=event.paid_at,
                    )
                )
