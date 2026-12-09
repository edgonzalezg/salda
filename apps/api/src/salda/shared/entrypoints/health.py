from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends

from salda.shared.application.ports import ReadinessProbePort


def create_health_router(provide_probe: Callable[[], ReadinessProbePort]) -> APIRouter:
    type Probe = Annotated[ReadinessProbePort, Depends(provide_probe)]
    router = APIRouter(include_in_schema=False)

    @router.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @router.get("/ready")
    def ready(probe: Probe) -> dict[str, str]:
        probe.check_ready()
        return {"status": "ready"}

    return router
