from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.requests import HTTPConnection

from salda.modules.rooms.adapters.memory import MemoryRoomRepository
from salda.modules.rooms.application.use_cases import RoomUseCases
from salda.modules.rooms.entrypoints.router import create_router
from salda.shared.application.events import EventSubscriberPort
from salda.shared.bootstrap.providers import get_event_bus
from salda.shared.domain.events import ChargePaidEvent


@asynccontextmanager
async def rooms_lifespan(app: FastAPI) -> AsyncGenerator[None]:
    event_bus = get_event_bus(app)
    use_cases = RoomUseCases(MemoryRoomRepository(), event_publisher=event_bus)
    app.state.room_use_cases = use_cases
    event_bus.subscribe(ChargePaidEvent, use_cases.on_charge_paid)
    yield


def provide_rooms(connection: HTTPConnection) -> RoomUseCases:
    use_cases = connection.app.state.room_use_cases
    assert isinstance(use_cases, RoomUseCases)
    return use_cases


def provide_event_subscriber(connection: HTTPConnection) -> EventSubscriberPort:
    return get_event_bus(connection.app)


router = create_router(provide_rooms, provide_event_subscriber)
