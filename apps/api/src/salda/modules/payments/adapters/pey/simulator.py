import json
import secrets
from decimal import Decimal

from salda.modules.payments.domain.charge import MetadataMap


class PeySimulatorAdapter:
    """Local sandbox PeyGatewayPort adapter used only when mode='simulation' is selected."""

    def __init__(self) -> None:
        self._links: dict[str, dict[str, object]] = {}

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
        idc = f"SIM{secrets.token_hex(4).upper()}"
        qr_payload = json.dumps(
            {
                "TYP": 20 if amount_mxn > 0 else 1,
                "v": "01",
                "ic": 0,
                "IDC": idc,
                "AMT": float(amount_mxn),
                "DES": concept,
                "REF": num_ref,
                "SIM": True,
            },
            separators=(",", ":"),
        )
        return {"id": idc, "qrString": qr_payload, "qrImage": None}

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
        tx_id = f"01SIM{secrets.token_hex(8).upper()}"
        codi_id = "".join(str(secrets.randbelow(10)) for _ in range(20))
        return {"transactionId": tx_id, "codiId": codi_id}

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
        link_id = f"01SIMLINK{secrets.token_hex(7).upper()}"
        url = f"https://app.pey.mx/payment-link/{link_id}"
        self._links[link_id] = {
            "id": link_id,
            "url": url,
            "amount": float(amount_mxn),
            "status": "PENDING",
            "hasTip": has_tip,
            "isMultiplePayments": is_multiple_payments,
            "simulated": True,
        }
        return {"id": link_id, "url": url}

    async def update_payment_link(self, *, link_id: str, amount_mxn: Decimal) -> dict[str, object]:
        entry = self._links.get(link_id)
        if entry is not None:
            entry["amount"] = float(amount_mxn)
        return {"id": link_id, "amount": float(amount_mxn), "updated": True}

    async def get_payment_link(self, *, link_id: str) -> dict[str, object]:
        return self._links.get(
            link_id,
            {"id": link_id, "status": "PENDING", "simulated": True},
        )
