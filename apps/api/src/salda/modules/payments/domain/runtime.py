from dataclasses import dataclass

from salda.modules.payments.domain.charge import PaymentMode


@dataclass(frozen=True, slots=True)
class PeyRuntimeConfig:
    api_configured: bool
    webhook_secret_configured: bool
    api_base_url: str
    success_url: str
    back_url: str


@dataclass(frozen=True, slots=True)
class GatewayStatus:
    api_configured: bool
    webhook_secret_configured: bool
    api_base_url: str
    default_mode: PaymentMode
