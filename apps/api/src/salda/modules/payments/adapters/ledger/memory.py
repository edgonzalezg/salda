from collections import deque
from threading import Lock

from salda.modules.payments.adapters.ledger.s3_snapshot import S3LedgerSnapshotStore
from salda.modules.payments.domain.charge import PaymentCharge
from salda.modules.payments.domain.webhook import WebhookRecord


class MemoryPaymentLedger:
    """Thread-safe in-memory ledger with bounded webhook replay deduplication."""

    def __init__(self, snapshot_store: S3LedgerSnapshotStore | None = None) -> None:
        self._lock = Lock()
        self._charges: dict[str, PaymentCharge] = {}
        self._by_external: dict[str, str] = {}
        self._webhooks: list[WebhookRecord] = []
        self._seen_webhook_ids: deque[str] = deque(maxlen=2048)
        self._seen_webhook_set: set[str] = set()
        self._snapshot_store = snapshot_store
        if snapshot_store is not None:
            charges, webhooks = snapshot_store.load()
            for charge in charges:
                self._charges[charge.id] = charge
                if charge.external_id:
                    self._by_external[charge.external_id] = charge.id
            self._webhooks.extend(webhooks)

    def save_charge(self, charge: PaymentCharge) -> None:
        with self._lock:
            self._charges[charge.id] = charge
            if charge.external_id:
                self._by_external[charge.external_id] = charge.id
            if self._snapshot_store is not None:
                self._snapshot_store.save(list(self._charges.values()), self._webhooks)

    def get_charge_by_id(self, charge_id: str) -> PaymentCharge | None:
        with self._lock:
            return self._charges.get(charge_id)

    def get_charge_by_external_id(self, external_id: str) -> PaymentCharge | None:
        with self._lock:
            charge_id = self._by_external.get(external_id)
            return self._charges.get(charge_id) if charge_id is not None else None

    def list_charges(self, limit: int = 25) -> list[PaymentCharge]:
        with self._lock:
            ordered = sorted(self._charges.values(), key=lambda c: c.created_at, reverse=True)
            return ordered[:limit]

    def has_webhook_id(self, msg_id: str) -> bool:
        with self._lock:
            return msg_id in self._seen_webhook_set

    def mark_webhook_id(self, msg_id: str) -> None:
        with self._lock:
            if msg_id in self._seen_webhook_set:
                return
            if len(self._seen_webhook_ids) == self._seen_webhook_ids.maxlen:
                oldest = self._seen_webhook_ids.popleft()
                self._seen_webhook_set.discard(oldest)
            self._seen_webhook_ids.append(msg_id)
            self._seen_webhook_set.add(msg_id)

    def save_webhook(self, record: WebhookRecord) -> None:
        with self._lock:
            self._webhooks.insert(0, record)
            del self._webhooks[100:]
            if self._snapshot_store is not None:
                self._snapshot_store.save(list(self._charges.values()), self._webhooks)

    def list_webhooks(self, limit: int = 25) -> list[WebhookRecord]:
        with self._lock:
            return list(self._webhooks[:limit])
