from salda.modules.settlements.application.ports.presets import (
    PresetCatalogPort,
    SettlementPreset,
)
from salda.modules.settlements.domain.obligation import Obligation, SettlementPlan
from salda.modules.settlements.domain.optimizer import optimize_obligations
from salda.modules.settlements.domain.splitter import obligations_from_expenses
from salda.shared.domain.errors import InvalidInputError


class SettlementUseCases:
    def __init__(self, catalog: PresetCatalogPort) -> None:
        self._catalog = catalog

    def list_presets(self) -> tuple[SettlementPreset, ...]:
        return self._catalog.list_presets()

    def demo(self) -> SettlementPlan:
        return self._catalog.list_presets()[0].plan

    def optimize(self, obligations: tuple[Obligation, ...]) -> SettlementPlan:
        try:
            return optimize_obligations(obligations)
        except ValueError as error:
            raise InvalidInputError("invalid_obligations", str(error)) from error

    def split(
        self,
        participants: tuple[str, ...],
        expenses: tuple[tuple[str, int, str], ...],
    ) -> SettlementPlan:
        try:
            raw = obligations_from_expenses(participants, expenses)
            return optimize_obligations(raw)
        except ValueError as error:
            raise InvalidInputError("invalid_expenses", str(error)) from error
