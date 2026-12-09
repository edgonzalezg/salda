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
from salda.shared.domain.errors import (
    ForbiddenError,
    InvalidInputError,
    NotFoundError,
    UnavailableError,
)


class PaymentLinkUseCases:
    """Creates, updates, and queries hosted pey payment links."""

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
                "Simulated payment links are disabled; use productive pey (live) only",
            )
        if not self._config.api_configured:
            raise UnavailableError(
                "pey_not_configured", "PEY_API_KEY is not configured on the server"
            )
        return self._live_gateway

    async def create(
        self,
        *,
        amount_mxn: Decimal,
        concept: str,
        has_tip: bool,
        is_multiple_payments: bool,
        client_reference_id: str | None,
        mode: PaymentMode,
        metadata: MetadataMap | None = None,
    ) -> PaymentCharge:
        if amount_mxn <= Decimal(0) or amount_mxn > Decimal(1_000_000):
            raise InvalidInputError("invalid_amount", "Amount must be greater than 0 MXN")
        clean_amount = amount_mxn.quantize(Decimal("0.01"))
        clean_concept = concept.strip()[:60] or "Cobro Salda"
        data = await self._gateway(mode).create_payment_link(
            amount_mxn=clean_amount,
            success_url=self._config.success_url,
            back_url=self._config.back_url,
            has_tip=has_tip,
            is_multiple_payments=is_multiple_payments,
            client_reference_id=client_reference_id,
            metadata=metadata,
        )
        charge = PaymentCharge(
            id=f"chg_{uuid4().hex[:12]}",
            channel=PaymentChannel.PAYMENT_LINK,
            mode=PaymentMode.LIVE,
            status=PaymentStatus.PENDING,
            amount_mxn=clean_amount,
            concept=clean_concept,
            created_at=datetime.now(UTC),
            external_id=str(data.get("id", "")),
            payment_url=str(data.get("url", "")) or None,
            metadata=metadata,
        )
        self._ledger.save_charge(charge)
        return charge

    async def update_amount(
        self, *, link_id: str, amount_mxn: Decimal, mode: PaymentMode
    ) -> PaymentCharge:
        if amount_mxn <= Decimal(0) or amount_mxn > Decimal(1_000_000):
            raise InvalidInputError("invalid_amount", "Amount must be greater than 0 MXN")
        clean_amount = amount_mxn.quantize(Decimal("0.01"))
        existing = self._ledger.get_charge_by_external_id(link_id)
        effective_mode = existing.mode if existing else mode
        await self._gateway(effective_mode).update_payment_link(
            link_id=link_id, amount_mxn=clean_amount
        )
        if existing is None:
            raise NotFoundError("payment_link_not_found", "Payment link not found in local ledger")
        updated = existing.with_amount(clean_amount)
        self._ledger.save_charge(updated)
        return updated

    async def get(self, *, link_id: str, mode: PaymentMode) -> dict[str, object]:
        existing = self._ledger.get_charge_by_external_id(link_id)
        effective_mode = existing.mode if existing else mode
        data = await self._gateway(effective_mode).get_payment_link(link_id=link_id)
        if existing and str(data.get("status", "")).upper() in {"PAID", "COMPLETED"}:
            self._ledger.save_charge(existing.mark_paid(datetime.now(UTC)))
        return data
