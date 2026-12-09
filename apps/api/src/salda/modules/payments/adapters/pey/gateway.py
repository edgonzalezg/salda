from decimal import Decimal

from salda.modules.payments.adapters.pey.transport import PeyHttpTransport
from salda.modules.payments.domain.charge import MetadataMap


def _json_amount(amount_mxn: Decimal) -> int | float:
    return int(amount_mxn) if amount_mxn == amount_mxn.to_integral_value() else float(amount_mxn)


class PeyGatewayAdapter:
    """Implements PeyGatewayPort against live api.pey.mx endpoints."""

    def __init__(self, transport: PeyHttpTransport) -> None:
        self._transport = transport

    async def create_codi_qr(
        self,
        *,
        amount_mxn: Decimal,
        concept: str,
        expiration: int,
        num_ref: str,
        generate_image: bool,
        bank_account_id: str | None = None,
        metadata: MetadataMap | None = None,
    ) -> dict[str, object]:
        payload: dict[str, object] = {
            "amount": _json_amount(amount_mxn),
            "concept": concept,
            "expiration": expiration,
            "numRef": num_ref,
            "generateImage": generate_image,
        }
        if bank_account_id is not None:
            payload["bankAccountId"] = bank_account_id
        if metadata is not None:
            payload["metadata"] = metadata
        return await self._transport.request("POST", "/codi/qr", payload)

    async def create_codi_push(
        self,
        *,
        amount_mxn: Decimal,
        phone_number: str,
        concept: str,
        expiration: int,
        num_ref: str,
        bank_account_id: str | None = None,
        metadata: MetadataMap | None = None,
    ) -> dict[str, object]:
        payload: dict[str, object] = {
            "amount": _json_amount(amount_mxn),
            "phoneNumber": phone_number,
            "concept": concept,
            "expiration": expiration,
            "numRef": num_ref,
        }
        if bank_account_id is not None:
            payload["bankAccountId"] = bank_account_id
        if metadata is not None:
            payload["metadata"] = metadata
        return await self._transport.request("POST", "/codi/pn", payload)

    async def create_payment_link(
        self,
        *,
        amount_mxn: Decimal,
        success_url: str,
        back_url: str,
        has_tip: bool,
        is_multiple_payments: bool,
        client_reference_id: str | None = None,
        metadata: MetadataMap | None = None,
    ) -> dict[str, object]:
        payload: dict[str, object] = {
            "amount": _json_amount(amount_mxn),
            "successUrl": success_url,
            "backUrl": back_url,
            "hasTip": has_tip,
            "isMultiplePayments": is_multiple_payments,
        }
        if client_reference_id is not None:
            payload["clientReferenceId"] = client_reference_id
        if metadata is not None:
            payload["metadata"] = metadata
        return await self._transport.request("POST", "/payment-link/create", payload)

    async def update_payment_link(self, *, link_id: str, amount_mxn: Decimal) -> dict[str, object]:
        return await self._transport.request(
            "POST",
            "/payment-link/update",
            {"id": link_id, "amount": _json_amount(amount_mxn)},
        )

    async def get_payment_link(self, *, link_id: str) -> dict[str, object]:
        return await self._transport.request("GET", f"/payment-link/{link_id}")
