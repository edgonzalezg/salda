from salda.modules.settlements.adapters.presets.catalog import StaticPresetCatalogAdapter
from salda.modules.settlements.application.use_cases import SettlementUseCases
from salda.modules.settlements.entrypoints.router import create_router

_use_cases = SettlementUseCases(StaticPresetCatalogAdapter())


def provide_settlement_use_cases() -> SettlementUseCases:
    return _use_cases


router = create_router(provide_settlement_use_cases)
