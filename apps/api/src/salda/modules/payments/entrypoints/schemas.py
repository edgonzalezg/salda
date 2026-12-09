from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from salda.modules.payments.domain.charge import (
    PaymentChannel,
    PaymentCharge,
    PaymentMode,
    PaymentStatus,
)
from salda.modules.payments.domain.runtime import GatewayStatus
from salda.modules.payments.domain.webhook import WebhookRecord


class CreateCodiQrRequest(BaseModel):
    amount_mxn: Decimal = Field(ge=Decimal(0), le=Decimal(1_000_000))
    concept: str = Field(default="Cobro Salda", max_length=40)
    expiration: int = Field(default=600, ge=0, le=86_400)
    num_ref: str = Field(default="1001", pattern=r"^[0-9]{1,7}$")
    generate_image: bool = False
    bank_account_id: str | None = Field(default=None, pattern=r"^[0-9A-HJKMNP-TV-Z]{26}$")
    mode: PaymentMode = PaymentMode.LIVE
    metadata: dict[str, str] | None = None


class CreateCodiPushRequest(BaseModel):
    amount_mxn: Decimal = Field(gt=Decimal(0), le=Decimal(1_000_000))
    phone_number: str = Field(pattern=r"^[0-9]{10}$")
    concept: str = Field(default="Cobro Salda", max_length=40)
    expiration: int = Field(default=360, ge=360, le=86_400)
    num_ref: str = Field(default="1001", pattern=r"^[0-9]{1,7}$")
    bank_account_id: str | None = Field(default=None, pattern=r"^[0-9A-HJKMNP-TV-Z]{26}$")
    mode: PaymentMode = PaymentMode.LIVE
    metadata: dict[str, str] | None = None


class CreatePaymentLinkRequest(BaseModel):
    amount_mxn: Decimal = Field(gt=Decimal(0), le=Decimal(1_000_000))
    concept: str = Field(default="Cobro Salda", max_length=60)
    has_tip: bool = False
    is_multiple_payments: bool = False
    client_reference_id: str | None = Field(default=None, max_length=255)
    mode: PaymentMode = PaymentMode.LIVE
    metadata: dict[str, str] | None = None


class UpdatePaymentLinkRequest(BaseModel):
    amount_mxn: Decimal = Field(gt=Decimal(0), le=Decimal(1_000_000))
    mode: PaymentMode = PaymentMode.LIVE


class SimulateWebhookRequest(BaseModel):
    charge_id: str = Field(min_length=4, max_length=64)


class PaymentChargeResponse(BaseModel):
    id: str
    channel: PaymentChannel
    mode: PaymentMode
    status: PaymentStatus
    amount_mxn: str
    concept: str
    created_at: datetime
    external_id: str
    num_ref: str | None
    phone_number_masked: str | None
    qr_string: str | None
    qr_image_base64: str | None
    codi_id: str | None
    payment_url: str | None
    paid_at: datetime | None
    metadata: dict[str, str] | None

    @classmethod
    def from_domain(cls, charge: PaymentCharge) -> PaymentChargeResponse:
        return cls(
            id=charge.id,
            channel=charge.channel,
            mode=charge.mode,
            status=charge.status,
            amount_mxn=f"{charge.amount_mxn:.2f}",
            concept=charge.concept,
            created_at=charge.created_at,
            external_id=charge.external_id,
            num_ref=charge.num_ref,
            phone_number_masked=charge.phone_number_masked,
            qr_string=charge.qr_string,
            qr_image_base64=charge.qr_image_base64,
            codi_id=charge.codi_id,
            payment_url=charge.payment_url,
            paid_at=charge.paid_at,
            metadata=charge.metadata,
        )


class WebhookRecordResponse(BaseModel):
    id: str
    event_type: str
    verified: bool
    mode: PaymentMode
    received_at: datetime
    charge_external_id: str | None
    amount_mxn: str | None
    payload: dict[str, object]

    @classmethod
    def from_domain(cls, record: WebhookRecord) -> WebhookRecordResponse:
        return cls(
            id=record.id,
            event_type=record.event_type,
            verified=record.verified,
            mode=record.mode,
            received_at=record.received_at,
            charge_external_id=record.charge_external_id,
            amount_mxn=f"{record.amount_mxn:.2f}" if record.amount_mxn is not None else None,
            payload=record.payload,
        )


class GatewayStatusResponse(BaseModel):
    api_configured: bool
    webhook_secret_configured: bool
    api_base_url: str
    default_mode: PaymentMode

    @classmethod
    def from_domain(cls, status: GatewayStatus) -> GatewayStatusResponse:
        return cls(
            api_configured=status.api_configured,
            webhook_secret_configured=status.webhook_secret_configured,
            api_base_url=status.api_base_url,
            default_mode=status.default_mode,
        )
