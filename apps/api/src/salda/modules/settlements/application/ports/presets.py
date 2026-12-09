from dataclasses import dataclass
from typing import Protocol

from salda.modules.settlements.domain.obligation import SettlementPlan


@dataclass(frozen=True, slots=True)
class SettlementPreset:
    id: str
    title: str
    category: str
    summary: str
    plan: SettlementPlan


class PresetCatalogPort(Protocol):
    def list_presets(self) -> tuple[SettlementPreset, ...]: ...
