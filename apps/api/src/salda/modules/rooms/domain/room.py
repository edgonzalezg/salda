from dataclasses import dataclass, replace
from datetime import datetime
from enum import StrEnum


class RoomStatus(StrEnum):
    OPEN = "OPEN"
    PARTIAL = "PARTIAL"
    SETTLED = "SETTLED"


class RoomLegStatus(StrEnum):
    PENDING = "PENDING"
    ISSUED = "ISSUED"
    PAID = "PAID"


@dataclass(frozen=True, slots=True)
class NewRoomLeg:
    debtor: str
    creditor: str
    amount_cents: int


@dataclass(frozen=True, slots=True)
class RoomLeg:
    leg_id: str
    debtor: str
    creditor: str
    amount_cents: int
    status: RoomLegStatus = RoomLegStatus.PENDING
    charge_id: str | None = None
    channel: str | None = None
    external_id: str | None = None
    qr_string: str | None = None
    payment_url: str | None = None
    phone_masked: str | None = None
    paid_at: datetime | None = None

    def attach_charge(
        self,
        *,
        charge_id: str,
        channel: str,
        external_id: str,
        qr_string: str | None = None,
        payment_url: str | None = None,
        phone_masked: str | None = None,
    ) -> RoomLeg:
        if self.status is RoomLegStatus.PAID:
            raise ValueError("Cannot attach a charge to a paid leg")
        return replace(
            self,
            status=RoomLegStatus.ISSUED,
            charge_id=charge_id,
            channel=channel,
            external_id=external_id,
            qr_string=qr_string,
            payment_url=payment_url,
            phone_masked=phone_masked,
        )

    def mark_paid(self, paid_at: datetime) -> RoomLeg:
        if self.status is RoomLegStatus.PAID:
            return self
        return replace(self, status=RoomLegStatus.PAID, paid_at=paid_at)


@dataclass(frozen=True, slots=True)
class ClearingRoom:
    room_id: str
    title: str
    category: str
    mode: str
    original_cents: int
    residual_cents: int
    saved_cents: int
    reduction_ratio: float
    created_at: datetime
    legs: tuple[RoomLeg, ...]

    @property
    def paid_cents(self) -> int:
        return sum(leg.amount_cents for leg in self.legs if leg.status is RoomLegStatus.PAID)

    @property
    def paid_count(self) -> int:
        return sum(1 for leg in self.legs if leg.status is RoomLegStatus.PAID)

    @property
    def total_count(self) -> int:
        return len(self.legs)

    @property
    def progress_ratio(self) -> float:
        total_cents = sum(leg.amount_cents for leg in self.legs)
        if total_cents <= 0:
            return 0.0
        return round(self.paid_cents / total_cents, 4)

    @property
    def status(self) -> RoomStatus:
        if self.total_count > 0 and self.paid_count == self.total_count:
            return RoomStatus.SETTLED
        if self.paid_count > 0:
            return RoomStatus.PARTIAL
        return RoomStatus.OPEN

    def with_leg_charge(
        self,
        leg_id: str,
        *,
        charge_id: str,
        channel: str,
        external_id: str,
        qr_string: str | None = None,
        payment_url: str | None = None,
        phone_masked: str | None = None,
    ) -> ClearingRoom:
        found = False
        updated: list[RoomLeg] = []
        for leg in self.legs:
            if leg.leg_id == leg_id:
                found = True
                updated.append(
                    leg.attach_charge(
                        charge_id=charge_id,
                        channel=channel,
                        external_id=external_id,
                        qr_string=qr_string,
                        payment_url=payment_url,
                        phone_masked=phone_masked,
                    )
                )
            else:
                updated.append(leg)
        if not found:
            raise KeyError(leg_id)
        return replace(self, legs=tuple(updated))

    def with_charge_paid(self, charge_id: str, paid_at: datetime) -> ClearingRoom:
        changed = False
        updated: list[RoomLeg] = []
        for leg in self.legs:
            if leg.charge_id == charge_id:
                next_leg = leg.mark_paid(paid_at)
                changed = changed or (next_leg is not leg)
                updated.append(next_leg)
            else:
                updated.append(leg)
        if not changed:
            return self
        return replace(self, legs=tuple(updated))
