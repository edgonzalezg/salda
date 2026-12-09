from salda.modules.payments.application.ports.ledger import PaymentLedgerPort
from salda.modules.payments.domain.charge import PaymentCharge, PaymentMode
from salda.modules.payments.domain.runtime import GatewayStatus, PeyRuntimeConfig


class PaymentStatusUseCases:
    """Exposes gateway configuration status and recent non-PII ledger entries."""

    def __init__(self, *, config: PeyRuntimeConfig, ledger: PaymentLedgerPort) -> None:
        self._config = config
        self._ledger = ledger

    def gateway_status(self) -> GatewayStatus:
        mode = PaymentMode.LIVE if self._config.api_configured else PaymentMode.SIMULATION
        return GatewayStatus(
            api_configured=self._config.api_configured,
            webhook_secret_configured=self._config.webhook_secret_configured,
            api_base_url=self._config.api_base_url,
            default_mode=mode,
        )

    def list_charges(self) -> list[PaymentCharge]:
        return self._ledger.list_charges()
