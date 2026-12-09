from datetime import UTC, datetime
from decimal import Decimal
from uuid import uuid4

from salda.modules.payments.application.ports.gateway import PeyGatewayPort
from salda.modules.payments.application.ports.ledger import PaymentLedgerPort
from salda.modules.payments.domain.charge import (
    MetadataMap,
    PaymentChannel,
    PaymentCharge,
    PaymentMode,
    PaymentStatus,
)
from salda.modules.payments.domain.runtime import PeyRuntimeConfig
from salda.shared.domain.errors import ForbiddenError, InvalidInputError, UnavailableError


def _quantize(amount: Decimal) -> Decimal:
    return amount.quantize(Decimal("0.01"))


def _mask_phone(phone: str) -> str:
    return f"••••••{phone[-4:]}"


class CodiUseCases:
    """Issues CoDi QR codes and Banxico push notifications via pey."""

    def __init__(
        self,
        *,
        config: PeyRuntimeConfig,
        live_gateway: PeyGatewayPort,
        ledger: PaymentLedgerPort,
    ) -> None:
        self._config = config
        self._live_gateway = live_gateway
        self._ledger = ledger

    def _gateway(self, mode: PaymentMode) -> PeyGatewayPort:
        if mode is not PaymentMode.LIVE:
            raise ForbiddenError(
                "simulation_forbidden",
                "Simulated CoDi charges are disabled; use productive pey (live) only",
            )
        if not self._config.api_configured:
            raise UnavailableError(
                "pey_not_configured", "PEY_API_KEY is not configured on the server"
            )
        return self._live_gateway

    async def create_qr(
        self,
        *,
        amount_mxn: Decimal,
        concept: str,
        expiration: int,
        num_ref: str,
        generate_image: bool,
        mode: PaymentMode,
        bank_account_id: str | None = None,
        metadata: MetadataMap | None = None,
    ) -> PaymentCharge:
        if amount_mxn < Decimal(0) or amount_mxn > Decimal(1_000_000):
            raise InvalidInputError("invalid_amount", "Amount must be between 0 and 1,000,000 MXN")
        if expiration != 0 and expiration < 360:
            raise InvalidInputError("invalid_expiration", "Expiration must be 0 or at least 360s")
        clean_amount = _quantize(amount_mxn)
        clean_concept = concept.strip()[:40] or "Cobro Salda"
        data = await self._gateway(mode).create_codi_qr(
            amount_mxn=clean_amount,
            concept=clean_concept,
            expiration=expiration,
            num_ref=num_ref,
            generate_image=generate_image,
            bank_account_id=bank_account_id,
            metadata=metadata,
        )
        charge = PaymentCharge(
            id=f"chg_{uuid4().hex[:12]}",
            channel=PaymentChannel.CODI_QR,
            mode=PaymentMode.LIVE,
            status=PaymentStatus.PENDING,
            amount_mxn=clean_amount,
            concept=clean_concept,
            created_at=datetime.now(UTC),
            external_id=str(data.get("id", "")),
            num_ref=num_ref,
            qr_string=str(data.get("qrString", "")) or None,
            qr_image_base64=str(data["qrImage"]) if data.get("qrImage") else None,
            metadata=metadata,
        )
        self._ledger.save_charge(charge)
        return charge

    async def send_push(
        self,
        *,
        amount_mxn: Decimal,
        phone_number: str,
        concept: str,
        expiration: int,
        num_ref: str,
        mode: PaymentMode,
        bank_account_id: str | None = None,
        metadata: MetadataMap | None = None,
    ) -> PaymentCharge:
        if amount_mxn <= Decimal(0) or amount_mxn > Decimal(1_000_000):
            raise InvalidInputError("invalid_amount", "Amount must be > 0 and <= 1,000,000 MXN")
        if len(phone_number) != 10 or not phone_number.isdigit():
            raise InvalidInputError("invalid_phone", "Phone number must be 10 numeric digits")
        if expiration < 360:
            raise InvalidInputError("invalid_expiration", "Push expiration must be at least 360s")
        clean_amount = _quantize(amount_mxn)
        clean_concept = concept.strip()[:40] or "Cobro Salda"
        data = await self._gateway(mode).create_codi_push(
            amount_mxn=clean_amount,
            phone_number=phone_number,
            concept=clean_concept,
            expiration=expiration,
            num_ref=num_ref,
            bank_account_id=bank_account_id,
            metadata=metadata,
        )
        charge = PaymentCharge(
            id=f"chg_{uuid4().hex[:12]}",
            channel=PaymentChannel.CODI_PUSH,
            mode=PaymentMode.LIVE,
            status=PaymentStatus.PENDING,
            amount_mxn=clean_amount,
            concept=clean_concept,
            created_at=datetime.now(UTC),
            external_id=str(data.get("transactionId", "")),
            num_ref=num_ref,
            phone_number_masked=_mask_phone(phone_number),
            codi_id=str(data.get("codiId", "")) or None,
            metadata=metadata,
        )
        self._ledger.save_charge(charge)
        return charge
