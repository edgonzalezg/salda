import json
from contextlib import suppress
from datetime import datetime
from decimal import Decimal

from botocore.exceptions import BotoCoreError, ClientError

from salda.config.settings import StorageSettings
from salda.modules.payments.domain.charge import (
    PaymentChannel,
    PaymentCharge,
    PaymentMode,
    PaymentStatus,
)
from salda.modules.payments.domain.webhook import WebhookRecord
from salda.shared.adapters.storage import s3_client

SNAPSHOT_KEY = "ledger/non-pii-snapshot.json"


class S3LedgerSnapshotStore:
    """Persists strictly non-PII ledger snapshots to S3/RustFS."""

    def __init__(self, settings: StorageSettings) -> None:
        self._settings = settings

    def save(self, charges: list[PaymentCharge], webhooks: list[WebhookRecord]) -> None:
        payload = {
            "charges": [
                {
                    "id": c.id,
                    "channel": c.channel.value,
                    "mode": c.mode.value,
                    "status": c.status.value,
                    "amount_mxn": str(c.amount_mxn),
                    "concept": c.concept,
                    "created_at": c.created_at.isoformat(),
                    "external_id": c.external_id,
                    "num_ref": c.num_ref,
                    "phone_number_masked": c.phone_number_masked,
                    "qr_string": c.qr_string,
                    "codi_id": c.codi_id,
                    "payment_url": c.payment_url,
                    "paid_at": c.paid_at.isoformat() if c.paid_at else None,
                }
                for c in charges[-100:]
            ],
            "webhooks": [
                {
                    "id": w.id,
                    "event_type": w.event_type,
                    "verified": w.verified,
                    "mode": w.mode.value,
                    "received_at": w.received_at.isoformat(),
                    "charge_external_id": w.charge_external_id,
                    "amount_mxn": str(w.amount_mxn) if w.amount_mxn is not None else None,
                }
                for w in webhooks[:50]
            ],
        }
        # Best-effort persistence keeps payment issuance resilient if storage blips.
        with suppress(BotoCoreError, ClientError):
            s3_client(self._settings).put_object(
                Bucket=self._settings.bucket,
                Key=SNAPSHOT_KEY,
                Body=json.dumps(payload).encode(),
                ContentType="application/json",
            )

    def load(self) -> tuple[list[PaymentCharge], list[WebhookRecord]]:
        try:
            response = s3_client(self._settings).get_object(
                Bucket=self._settings.bucket,
                Key=SNAPSHOT_KEY,
            )
            data = json.loads(response["Body"].read().decode())
        except BotoCoreError, ClientError, ValueError, KeyError:
            return [], []

        charges: list[PaymentCharge] = []
        for item in data.get("charges", []):
            with suppress(KeyError, ValueError):
                charges.append(
                    PaymentCharge(
                        id=item["id"],
                        channel=PaymentChannel(item["channel"]),
                        mode=PaymentMode(item["mode"]),
                        status=PaymentStatus(item["status"]),
                        amount_mxn=Decimal(item["amount_mxn"]),
                        concept=item["concept"],
                        created_at=datetime.fromisoformat(item["created_at"]),
                        external_id=item["external_id"],
                        num_ref=item.get("num_ref"),
                        phone_number_masked=item.get("phone_number_masked"),
                        qr_string=item.get("qr_string"),
                        codi_id=item.get("codi_id"),
                        payment_url=item.get("payment_url"),
                        paid_at=(
                            datetime.fromisoformat(item["paid_at"]) if item.get("paid_at") else None
                        ),
                    )
                )

        webhooks: list[WebhookRecord] = []
        for item in data.get("webhooks", []):
            with suppress(KeyError, ValueError):
                webhooks.append(
                    WebhookRecord(
                        id=item["id"],
                        event_type=item["event_type"],
                        verified=bool(item["verified"]),
                        mode=PaymentMode(item["mode"]),
                        received_at=datetime.fromisoformat(item["received_at"]),
                        charge_external_id=item.get("charge_external_id"),
                        amount_mxn=Decimal(item["amount_mxn"]) if item.get("amount_mxn") else None,
                        payload={"type": item["event_type"], "restored": True},
                    )
                )

        return charges, webhooks
