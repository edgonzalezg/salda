from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import httpx
from fastapi import APIRouter, FastAPI, Request

from salda.config.settings import PeySettings, StorageSettings
from salda.modules.payments.adapters.ledger.memory import MemoryPaymentLedger
from salda.modules.payments.adapters.ledger.s3_snapshot import S3LedgerSnapshotStore
from salda.modules.payments.adapters.pey.gateway import PeyGatewayAdapter
from salda.modules.payments.adapters.pey.simulator import PeySimulatorAdapter
from salda.modules.payments.adapters.pey.transport import PeyHttpTransport
from salda.modules.payments.adapters.pey.webhooks import StandardWebhookVerifier
from salda.modules.payments.application.use_cases.codi import CodiUseCases
from salda.modules.payments.application.use_cases.payment_links import PaymentLinkUseCases
from salda.modules.payments.application.use_cases.status import PaymentStatusUseCases
from salda.modules.payments.application.use_cases.webhooks import WebhookUseCases
from salda.modules.payments.domain.runtime import PeyRuntimeConfig
from salda.modules.payments.entrypoints.payments_router import create_payments_router
from salda.modules.payments.entrypoints.webhooks_router import create_webhooks_router
from salda.shared.bootstrap.providers import get_event_bus


@asynccontextmanager
async def payments_lifespan(app: FastAPI) -> AsyncGenerator[None]:
    pey_settings = PeySettings()
    storage_settings = StorageSettings()
    config = PeyRuntimeConfig(
        api_configured=pey_settings.is_configured,
        webhook_secret_configured=bool(
            pey_settings.webhook_secret and pey_settings.webhook_secret.get_secret_value().strip()
        ),
        api_base_url=str(pey_settings.api_base_url).rstrip("/"),
        success_url=str(pey_settings.success_url),
        back_url=str(pey_settings.back_url),
    )
    http_client = httpx.AsyncClient()
    live_gateway = PeyGatewayAdapter(PeyHttpTransport(pey_settings, http_client))
    sim_gateway = PeySimulatorAdapter()
    snapshot_store = (
        S3LedgerSnapshotStore(storage_settings)
        if storage_settings.endpoint_url is not None
        else None
    )
    ledger = MemoryPaymentLedger(snapshot_store)
    verifier = StandardWebhookVerifier(pey_settings)

    event_bus = get_event_bus(app) if hasattr(app.state, "event_bus") else None

    app.state.codi_use_cases = CodiUseCases(
        config=config, live_gateway=live_gateway, sim_gateway=sim_gateway, ledger=ledger
    )
    app.state.link_use_cases = PaymentLinkUseCases(
        config=config, live_gateway=live_gateway, sim_gateway=sim_gateway, ledger=ledger
    )
    app.state.status_use_cases = PaymentStatusUseCases(config=config, ledger=ledger)
    app.state.webhook_use_cases = WebhookUseCases(
        config=config, ledger=ledger, verifier=verifier, event_publisher=event_bus
    )
    try:
        yield
    finally:
        await http_client.aclose()


def provide_codi(request: Request) -> CodiUseCases:
    use_cases = request.app.state.codi_use_cases
    assert isinstance(use_cases, CodiUseCases)
    return use_cases


def provide_links(request: Request) -> PaymentLinkUseCases:
    use_cases = request.app.state.link_use_cases
    assert isinstance(use_cases, PaymentLinkUseCases)
    return use_cases


def provide_status(request: Request) -> PaymentStatusUseCases:
    use_cases = request.app.state.status_use_cases
    assert isinstance(use_cases, PaymentStatusUseCases)
    return use_cases


def provide_webhooks(request: Request) -> WebhookUseCases:
    use_cases = request.app.state.webhook_use_cases
    assert isinstance(use_cases, WebhookUseCases)
    return use_cases


router = APIRouter()
router.include_router(create_payments_router(provide_codi, provide_links, provide_status))
router.include_router(create_webhooks_router(provide_webhooks))
