from dataclasses import dataclass, replace
from datetime import datetime
from decimal import Decimal
from enum import StrEnum

type MetadataMap = dict[str, str]


class PaymentChannel(StrEnum):
    CODI_QR = "codi_qr"
    CODI_PUSH = "codi_push"
    PAYMENT_LINK = "payment_link"


class PaymentMode(StrEnum):
    LIVE = "live"
    SIMULATION = "simulation"


class PaymentStatus(StrEnum):
    PENDING = "PENDING"
    PAID = "PAID"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"


@dataclass(frozen=True, slots=True)
class PaymentCharge:
    id: str
    channel: PaymentChannel
    mode: PaymentMode
    status: PaymentStatus
    amount_mxn: Decimal
    concept: str
    created_at: datetime
    external_id: str
    num_ref: str | None = None
    phone_number_masked: str | None = None
    qr_string: str | None = None
    qr_image_base64: str | None = None
    codi_id: str | None = None
    payment_url: str | None = None
    paid_at: datetime | None = None
    metadata: MetadataMap | None = None

    def mark_paid(self, paid_at: datetime) -> PaymentCharge:
        return replace(self, status=PaymentStatus.PAID, paid_at=paid_at)

    def with_amount(self, amount_mxn: Decimal) -> PaymentCharge:
        return replace(self, amount_mxn=amount_mxn)
