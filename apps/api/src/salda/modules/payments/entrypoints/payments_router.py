from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from salda.modules.payments.application.use_cases.codi import CodiUseCases
from salda.modules.payments.application.use_cases.payment_links import PaymentLinkUseCases
from salda.modules.payments.application.use_cases.status import PaymentStatusUseCases
from salda.modules.payments.domain.charge import PaymentMode
from salda.modules.payments.entrypoints.schemas import (
    CreateCodiPushRequest,
    CreateCodiQrRequest,
    CreatePaymentLinkRequest,
    GatewayStatusResponse,
    PaymentChargeResponse,
    UpdatePaymentLinkRequest,
)


def create_payments_router(
    provide_codi: Callable[..., CodiUseCases],
    provide_links: Callable[..., PaymentLinkUseCases],
    provide_status: Callable[..., PaymentStatusUseCases],
) -> APIRouter:
    type Codi = Annotated[CodiUseCases, Depends(provide_codi)]
    type Links = Annotated[PaymentLinkUseCases, Depends(provide_links)]
    type Status = Annotated[PaymentStatusUseCases, Depends(provide_status)]

    router = APIRouter(prefix="/api/payments", tags=["payments"])

    @router.get("/status", summary="Inspect pey API integration status")
    def get_status(status: Status) -> GatewayStatusResponse:
        return GatewayStatusResponse.from_domain(status.gateway_status())

    @router.get("/charges", summary="List recent non-PII charges")
    def list_charges(status: Status) -> list[PaymentChargeResponse]:
        return [PaymentChargeResponse.from_domain(c) for c in status.list_charges()]

    @router.post("/codi/qr", status_code=201, summary="Create a CoDi QR via pey")
    async def create_codi_qr(payload: CreateCodiQrRequest, codi: Codi) -> PaymentChargeResponse:
        charge = await codi.create_qr(
            amount_mxn=payload.amount_mxn,
            concept=payload.concept,
            expiration=payload.expiration,
            num_ref=payload.num_ref,
            generate_image=payload.generate_image,
            bank_account_id=payload.bank_account_id,
            mode=payload.mode,
            metadata=payload.metadata,
        )
        return PaymentChargeResponse.from_domain(charge)

    @router.post("/codi/push", summary="Send a CoDi push notification via pey")
    async def send_codi_push(payload: CreateCodiPushRequest, codi: Codi) -> PaymentChargeResponse:
        charge = await codi.send_push(
            amount_mxn=payload.amount_mxn,
            phone_number=payload.phone_number,
            concept=payload.concept,
            expiration=payload.expiration,
            num_ref=payload.num_ref,
            bank_account_id=payload.bank_account_id,
            mode=payload.mode,
            metadata=payload.metadata,
        )
        return PaymentChargeResponse.from_domain(charge)

    @router.post("/links", summary="Create a hosted pey payment link")
    async def create_payment_link(
        payload: CreatePaymentLinkRequest, links: Links
    ) -> PaymentChargeResponse:
        charge = await links.create(
            amount_mxn=payload.amount_mxn,
            concept=payload.concept,
            has_tip=payload.has_tip,
            is_multiple_payments=payload.is_multiple_payments,
            client_reference_id=payload.client_reference_id,
            mode=payload.mode,
            metadata=payload.metadata,
        )
        return PaymentChargeResponse.from_domain(charge)

    @router.post("/links/{link_id}/amount", summary="Update pending payment link amount")
    async def update_payment_link(
        link_id: str, payload: UpdatePaymentLinkRequest, links: Links
    ) -> PaymentChargeResponse:
        charge = await links.update_amount(
            link_id=link_id, amount_mxn=payload.amount_mxn, mode=payload.mode
        )
        return PaymentChargeResponse.from_domain(charge)

    @router.get("/links/{link_id}", summary="Fetch payment link details from pey")
    async def get_payment_link(
        link_id: str,
        links: Links,
        mode: Annotated[PaymentMode, Query()] = PaymentMode.LIVE,
    ) -> dict[str, object]:
        return await links.get(link_id=link_id, mode=mode)

    return router
