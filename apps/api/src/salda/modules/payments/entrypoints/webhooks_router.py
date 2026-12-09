from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from salda.modules.payments.application.use_cases.webhooks import WebhookUseCases
from salda.modules.payments.entrypoints.schemas import WebhookRecordResponse


def create_webhooks_router(provide_webhooks: Callable[..., WebhookUseCases]) -> APIRouter:
    type Webhooks = Annotated[WebhookUseCases, Depends(provide_webhooks)]

    router = APIRouter(prefix="/api/webhooks/pey", tags=["webhooks"])

    @router.get("", summary="List received pey webhooks")
    def list_webhooks(webhooks: Webhooks) -> list[WebhookRecordResponse]:
        return [WebhookRecordResponse.from_domain(w) for w in webhooks.list_recent()]

    @router.post("", summary="Receive and verify pey Standard Webhooks")
    async def receive_webhook(request: Request, webhooks: Webhooks) -> WebhookRecordResponse:
        raw_body = await request.body()
        record = webhooks.ingest(raw_body=raw_body, headers=dict(request.headers))
        return WebhookRecordResponse.from_domain(record)

    return router
