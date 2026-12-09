from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from importlib.metadata import version

from fastapi import FastAPI
from fastapi.routing import APIRoute

from salda.modules.payments.bootstrap.providers import (
    payments_lifespan,
)
from salda.modules.payments.bootstrap.providers import (
    router as payments_router,
)
from salda.modules.rooms.bootstrap.providers import rooms_lifespan
from salda.modules.rooms.bootstrap.providers import router as rooms_router
from salda.modules.settlements.bootstrap.providers import router as settlements_router
from salda.shared.bootstrap.providers import event_bus_lifespan, health_router
from salda.shared.entrypoints.errors import register_error_handlers
from salda.shared.entrypoints.security_middleware import SecurityMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    async with event_bus_lifespan(app), payments_lifespan(app), rooms_lifespan(app):
        yield


def get_operation_id(route: APIRoute) -> str:
    return route.name


def create_app() -> FastAPI:
    app = FastAPI(
        title="Salda API",
        version=version("salda"),
        redirect_slashes=False,
        lifespan=lifespan,
        generate_unique_id_function=get_operation_id,
    )
    app.add_middleware(SecurityMiddleware)
    register_error_handlers(app)
    app.include_router(health_router)
    app.include_router(payments_router)
    app.include_router(settlements_router)
    app.include_router(rooms_router)
    return app
