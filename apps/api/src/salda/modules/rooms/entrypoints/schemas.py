from pydantic import BaseModel, Field

from salda.modules.rooms.domain.room import ClearingRoom, RoomLeg, RoomLegStatus, RoomStatus


class CreateRoomLegInput(BaseModel):
    debtor: str = Field(min_length=1, max_length=60)
    creditor: str = Field(min_length=1, max_length=60)
    amount_cents: int = Field(gt=0, le=100_000_000)


class CreateRoomRequest(BaseModel):
    title: str = Field(min_length=1, max_length=100)
    category: str = Field(min_length=1, max_length=40)
    mode: str = Field(min_length=1, max_length=40)
    original_cents: int = Field(gt=0, le=1_000_000_000)
    residual_cents: int = Field(gt=0, le=1_000_000_000)
    saved_cents: int = Field(ge=0, le=1_000_000_000)
    reduction_ratio: float = Field(ge=0.0, le=1.0)
    legs: list[CreateRoomLegInput] = Field(min_length=1, max_length=40)


class AttachLegChargeRequest(BaseModel):
    charge_id: str = Field(min_length=1, max_length=64)
    channel: str = Field(min_length=1, max_length=32)
    external_id: str = Field(min_length=1, max_length=128)
    qr_string: str | None = Field(default=None, max_length=4096)
    payment_url: str | None = Field(default=None, max_length=1024)
    phone_masked: str | None = Field(default=None, max_length=32)


class RoomLegResponse(BaseModel):
    leg_id: str
    debtor: str
    creditor: str
    amount_cents: int
    status: RoomLegStatus
    charge_id: str | None
    channel: str | None
    external_id: str | None
    qr_string: str | None
    payment_url: str | None
    phone_masked: str | None
    paid_at: str | None

    @classmethod
    def from_domain(cls, leg: RoomLeg) -> RoomLegResponse:
        return cls(
            leg_id=leg.leg_id,
            debtor=leg.debtor,
            creditor=leg.creditor,
            amount_cents=leg.amount_cents,
            status=leg.status,
            charge_id=leg.charge_id,
            channel=leg.channel,
            external_id=leg.external_id,
            qr_string=leg.qr_string,
            payment_url=leg.payment_url,
            phone_masked=leg.phone_masked,
            paid_at=leg.paid_at.isoformat() if leg.paid_at is not None else None,
        )


class ClearingRoomResponse(BaseModel):
    room_id: str
    title: str
    category: str
    mode: str
    status: RoomStatus
    original_cents: int
    residual_cents: int
    saved_cents: int
    paid_cents: int
    reduction_ratio: float
    progress_ratio: float
    paid_count: int
    total_count: int
    created_at: str
    legs: list[RoomLegResponse]

    @classmethod
    def from_domain(cls, room: ClearingRoom) -> ClearingRoomResponse:
        return cls(
            room_id=room.room_id,
            title=room.title,
            category=room.category,
            mode=room.mode,
            status=room.status,
            original_cents=room.original_cents,
            residual_cents=room.residual_cents,
            saved_cents=room.saved_cents,
            paid_cents=room.paid_cents,
            reduction_ratio=room.reduction_ratio,
            progress_ratio=room.progress_ratio,
            paid_count=room.paid_count,
            total_count=room.total_count,
            created_at=room.created_at.isoformat(),
            legs=[RoomLegResponse.from_domain(leg) for leg in room.legs],
        )
