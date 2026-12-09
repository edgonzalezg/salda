import base64
import hashlib
import hmac
import json
import time
from decimal import Decimal

import pytest
from pydantic import SecretStr

from salda.config.settings import PeySettings
from salda.modules.payments.adapters.ledger.memory import MemoryPaymentLedger
from salda.modules.payments.adapters.pey.simulator import PeySimulatorAdapter
from salda.modules.payments.adapters.pey.webhooks import StandardWebhookVerifier
from salda.modules.payments.application.use_cases.codi import CodiUseCases
from salda.modules.payments.application.use_cases.webhooks import WebhookUseCases
from salda.modules.payments.domain.charge import PaymentMode, PaymentStatus
from salda.modules.payments.domain.runtime import PeyRuntimeConfig
from salda.shared.domain.errors import (
    ConflictError,
    ForbiddenError,
    InvalidInputError,
    UnauthorizedError,
    UnavailableError,
)


def _sign(raw_secret_b64: str, msg_id: str, ts: str, body: bytes) -> str:
    sig = base64.b64encode(
        hmac.new(
            base64.b64decode(raw_secret_b64),
            f"{msg_id}.{ts}.".encode() + body,
            hashlib.sha256,
        ).digest()
    ).decode()
    return f"v1,{sig}"


@pytest.mark.anyio
async def test_codi_pii_masking_and_webhook_replay_protection() -> None:
    raw_secret = base64.b64encode(b"salda-test-webhook-secret-key").decode()
    settings = PeySettings(
        api_key=SecretStr("sk_test_fake"),
        webhook_secret=SecretStr(f"whsec_{raw_secret}"),
    )
    config = PeyRuntimeConfig(
        api_configured=True,
        webhook_secret_configured=True,
        api_base_url="https://api.pey.mx",
        success_url="https://salda.edggdev.cloud/payment-success",
        back_url="https://salda.edggdev.cloud/",
    )
    gateway = PeySimulatorAdapter()
    ledger = MemoryPaymentLedger()
    codi = CodiUseCases(config=config, live_gateway=gateway, ledger=ledger)
    webhooks = WebhookUseCases(
        config=config, ledger=ledger, verifier=StandardWebhookVerifier(settings)
    )

    push = await codi.send_push(
        amount_mxn=Decimal("42.50"),
        phone_number="5512345678",
        concept="Mesa 4",
        expiration=360,
        num_ref="1001",
        mode=PaymentMode.LIVE,
    )
    assert push.phone_number_masked == "••••••5678"
    assert "5512345678" not in repr(push)
    assert push.mode is PaymentMode.LIVE

    qr = await codi.create_qr(
        amount_mxn=Decimal("150.00"),
        concept="Mesa 4",
        expiration=600,
        num_ref="1001",
        generate_image=False,
        mode=PaymentMode.LIVE,
    )
    body = json.dumps(
        {"type": "codi.qr.payment_received", "codiQrId": qr.external_id, "amount": 150}
    ).encode()
    ts = str(int(time.time()))
    headers = {
        "webhook-id": "msg_1",
        "webhook-timestamp": ts,
        "webhook-signature": _sign(raw_secret, "msg_1", ts, body),
    }

    record = webhooks.ingest(raw_body=body, headers=headers)
    assert record.verified is True
    updated = ledger.get_charge_by_id(qr.id)
    assert updated is not None
    assert updated.status is PaymentStatus.PAID

    with pytest.raises(ConflictError):
        webhooks.ingest(raw_body=body, headers=headers)

    old_ts = str(int(time.time()) - 900)
    with pytest.raises(UnauthorizedError):
        webhooks.ingest(
            raw_body=body,
            headers={
                "webhook-id": "msg_old",
                "webhook-timestamp": old_ts,
                "webhook-signature": _sign(raw_secret, "msg_old", old_ts, body),
            },
        )

    with pytest.raises(ForbiddenError):
        await codi.create_qr(
            amount_mxn=Decimal("1.00"),
            concept="Sim banned",
            expiration=360,
            num_ref="1",
            generate_image=False,
            mode=PaymentMode.SIMULATION,
        )

    with pytest.raises(InvalidInputError):
        await codi.send_push(
            amount_mxn=Decimal(10),
            phone_number="123",
            concept="Bad",
            expiration=360,
            num_ref="1",
            mode=PaymentMode.LIVE,
        )


def test_webhook_fails_closed_without_secret() -> None:
    settings = PeySettings(webhook_secret=None)
    config = PeyRuntimeConfig(
        api_configured=False,
        webhook_secret_configured=False,
        api_base_url="https://api.pey.mx",
        success_url="https://salda.edggdev.cloud/payment-success",
        back_url="https://salda.edggdev.cloud/",
    )
    webhooks = WebhookUseCases(
        config=config,
        ledger=MemoryPaymentLedger(),
        verifier=StandardWebhookVerifier(settings),
    )
    with pytest.raises(UnavailableError):
        webhooks.ingest(raw_body=b"{}", headers={})
