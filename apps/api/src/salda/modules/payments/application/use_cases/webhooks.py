import json
from datetime import UTC, datetime
from decimal import Decimal
from uuid import uuid4

from salda.modules.payments.application.ports.ledger import PaymentLedgerPort
from salda.modules.payments.application.ports.webhook_verifier import WebhookVerifierPort
from salda.modules.payments.domain.charge import PaymentChannel, PaymentMode
from salda.modules.payments.domain.runtime import PeyRuntimeConfig
from salda.modules.payments.domain.webhook import WebhookRecord
from salda.shared.application.events import EventPublisherPort
from salda.shared.domain.errors import (
    ConflictError,
    ForbiddenError,
    InvalidInputError,
    NotFoundError,
    UnauthorizedError,
    UnavailableError,
)
from salda.shared.domain.events import ChargePaidEvent


class WebhookUseCases:
    """Verifies incoming pey Standard Webhooks and reconciles charge statuses."""

    def __init__(
        self,
        *,
        config: PeyRuntimeConfig,
        ledger: PaymentLedgerPort,
        verifier: WebhookVerifierPort,
        event_publisher: EventPublisherPort | None = None,
    ) -> None:
        self._config = config
        self._ledger = ledger
        self._verifier = verifier
        self._event_publisher = event_publisher

    def list_recent(self) -> list[WebhookRecord]:
        return self._ledger.list_webhooks()

    def ingest(self, *, raw_body: bytes, headers: dict[str, str]) -> WebhookRecord:
        if not self._config.webhook_secret_configured:
            raise UnavailableError(
                "webhook_secret_not_configured",
                "PEY_WEBHOOK_SECRET must be configured before accepting live webhooks",
            )
        if not self._verifier.verify(raw_body=raw_body, headers=headers):
            raise UnauthorizedError(
                "invalid_webhook_signature", "Standard Webhooks signature failed"
            )
        normalized = {k.lower(): v for k, v in headers.items()}
        msg_id = normalized.get("webhook-id", "")
        if msg_id and self._ledger.has_webhook_id(msg_id):
            raise ConflictError(
                "webhook_replay_detected", "Webhook delivery ID was already processed"
            )
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as error:
            raise InvalidInputError(
                "invalid_webhook_payload", "Webhook body must be valid JSON"
            ) from error
        if not isinstance(payload, dict):
            raise InvalidInputError("invalid_webhook_payload", "Webhook body must be a JSON object")
        if msg_id:
            self._ledger.mark_webhook_id(msg_id)
        return self._record(payload=payload, verified=True, mode=PaymentMode.LIVE)

    def simulate_for_local_charge(self, *, charge_id: str) -> WebhookRecord:
        charge = self._ledger.get_charge_by_id(charge_id)
        if charge is None:
            raise NotFoundError("charge_not_found", "Charge not found")
        if charge.mode is not PaymentMode.SIMULATION:
            raise ForbiddenError(
                "cannot_simulate_live_charge",
                "Local webhook simulation is forbidden for live pey charges",
            )
        now = datetime.now(UTC)
        event_by_channel = {
            PaymentChannel.CODI_QR: "codi.qr.payment_received",
            PaymentChannel.CODI_PUSH: "codi.pn.payment_received",
            PaymentChannel.PAYMENT_LINK: "payment-link.status_update",
        }
        payload: dict[str, object] = {
            "type": event_by_channel[charge.channel],
            "amount": float(charge.amount_mxn),
            "concept": charge.concept,
            "datePaid": int(now.timestamp()),
            "numRef": charge.num_ref or "0",
            "transactionId": charge.external_id,
            "simulated": True,
        }
        if charge.channel is PaymentChannel.CODI_QR:
            payload["codiQrId"] = charge.external_id
        elif charge.channel is PaymentChannel.CODI_PUSH:
            payload["codiId"] = charge.codi_id or charge.external_id
        else:
            payload["paymentLinkId"] = charge.external_id
            payload["status"] = "PAID"
        return self._record(payload=payload, verified=True, mode=PaymentMode.SIMULATION)

    def _record(
        self, *, payload: dict[str, object], verified: bool, mode: PaymentMode
    ) -> WebhookRecord:
        event_type = str(payload.get("type", "unknown"))
        external_id = (
            payload.get("codiQrId")
            or payload.get("paymentLinkId")
            or payload.get("transactionId")
            or payload.get("id")
        )
        external_str = str(external_id) if external_id else None
        raw_amount = payload.get("amount")
        amount_mxn = (
            Decimal(str(raw_amount)).quantize(Decimal("0.01")) if raw_amount is not None else None
        )
        now = datetime.now(UTC)
        if external_str is not None:
            charge = self._ledger.get_charge_by_external_id(external_str)
            if charge is not None:
                paid_charge = charge.mark_paid(now)
                self._ledger.save_charge(paid_charge)
                if self._event_publisher is not None:
                    self._event_publisher.publish(
                        ChargePaidEvent(
                            charge_id=paid_charge.id,
                            external_id=paid_charge.external_id,
                            paid_at=now,
                        )
                    )
        record = WebhookRecord(
            id=f"wh_{uuid4().hex[:12]}",
            event_type=event_type,
            verified=verified,
            mode=mode,
            received_at=now,
            charge_external_id=external_str,
            amount_mxn=amount_mxn,
            payload=payload,
        )
        self._ledger.save_webhook(record)
        return record
