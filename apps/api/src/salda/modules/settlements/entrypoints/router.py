from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends

from salda.modules.settlements.application.ports.presets import SettlementPreset
from salda.modules.settlements.application.use_cases import SettlementUseCases
from salda.modules.settlements.domain.obligation import Obligation, SettlementPlan
from salda.modules.settlements.entrypoints.schemas import (
    OptimizeRequest,
    SplitExpensesRequest,
)


def create_router(provide_use_cases: Callable[[], SettlementUseCases]) -> APIRouter:
    type UseCases = Annotated[SettlementUseCases, Depends(provide_use_cases)]
    router = APIRouter(prefix="/api/settlements", tags=["settlements"])

    @router.get("/presets", summary="List ready-to-run settlement presets")
    def presets(use_cases: UseCases) -> list[SettlementPreset]:
        return list(use_cases.list_presets())

    @router.get("/demo", summary="Default supplier cycle settlement preview")
    def demo_settlement(use_cases: UseCases) -> SettlementPlan:
        return use_cases.demo()

    @router.post("/optimize", summary="Minimize transfers for any directed debt graph")
    def optimize(payload: OptimizeRequest, use_cases: UseCases) -> SettlementPlan:
        edges = tuple(
            Obligation(item.debtor, item.creditor, item.amount_cents)
            for item in payload.obligations
        )
        return use_cases.optimize(edges)

    @router.post("/split", summary="Split shared group expenses into minimum transfers")
    def split(payload: SplitExpensesRequest, use_cases: UseCases) -> SettlementPlan:
        items = tuple((e.payer, e.amount_cents, e.label) for e in payload.expenses)
        return use_cases.split(tuple(payload.participants), items)

    return router
