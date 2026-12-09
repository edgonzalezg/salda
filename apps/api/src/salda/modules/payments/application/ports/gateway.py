from decimal import Decimal
from typing import Protocol

from salda.modules.payments.domain.charge import MetadataMap


class PeyGatewayPort(Protocol):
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
    ) -> dict[str, object]: ...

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
    ) -> dict[str, object]: ...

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
    ) -> dict[str, object]: ...

    async def update_payment_link(
        self,
        *,
        link_id: str,
        amount_mxn: Decimal,
    ) -> dict[str, object]: ...

    async def get_payment_link(self, *, link_id: str) -> dict[str, object]: ...
