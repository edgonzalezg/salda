from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from salda.modules.payments.domain.charge import PaymentMode


@dataclass(frozen=True, slots=True)
class WebhookRecord:
    id: str
    event_type: str
    verified: bool
    mode: PaymentMode
    received_at: datetime
    charge_external_id: str | None
    amount_mxn: Decimal | None
    payload: dict[str, object]
