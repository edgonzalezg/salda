from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from salda.config.settings import NatsSettings, StorageSettings
from salda.shared.adapters.event_bus import InMemoryEventBus
from salda.shared.adapters.event_codec import JsonEventCodec
from salda.shared.adapters.nats_event_bus import NatsJetStreamEventBus
from salda.shared.adapters.storage import S3ReadinessProbe
from salda.shared.application.events import EventBusPort
from salda.shared.application.ports import ReadinessProbePort
from salda.shared.entrypoints.health import create_health_router


def provide_readiness_probe() -> ReadinessProbePort:
    return S3ReadinessProbe(StorageSettings())


@asynccontextmanager
async def event_bus_lifespan(app: FastAPI) -> AsyncGenerator[None]:
    nats_settings = NatsSettings()
    if nats_settings.url is not None and nats_settings.url.strip():
        bus = NatsJetStreamEventBus(
            url=nats_settings.url.strip(),
            stream_name=nats_settings.stream,
            codec=JsonEventCodec(),
        )
        await bus.start()
        app.state.event_bus = bus
        try:
            yield
        finally:
            await bus.close()
        return

    app.state.event_bus = InMemoryEventBus()
    yield


def get_event_bus(app: FastAPI) -> EventBusPort:
    bus: object = getattr(app.state, "event_bus", None)
    if bus is None:
        bus = InMemoryEventBus()
        app.state.event_bus = bus
    assert isinstance(bus, EventBusPort)
    return bus


health_router = create_health_router(provide_readiness_probe)
