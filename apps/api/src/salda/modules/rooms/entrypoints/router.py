import asyncio
from collections.abc import Callable
from contextlib import suppress
from typing import Annotated

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect

from salda.modules.rooms.application.use_cases import RoomUseCases
from salda.modules.rooms.domain.room import NewRoomLeg
from salda.modules.rooms.entrypoints.schemas import (
    AttachLegChargeRequest,
    ClearingRoomResponse,
    CreateRoomRequest,
)
from salda.shared.application.events import EventSubscriberPort
from salda.shared.domain.errors import ApplicationError
from salda.shared.domain.events import RoomUpdatedEvent


def create_router(
    provide_use_cases: Callable[..., RoomUseCases],
    provide_event_subscriber: Callable[..., EventSubscriberPort],
) -> APIRouter:
    type UseCases = Annotated[RoomUseCases, Depends(provide_use_cases)]
    router = APIRouter(prefix="/api/rooms", tags=["rooms"])

    @router.post("", status_code=201, summary="Create a multi-party clearing room")
    def create_room(payload: CreateRoomRequest, use_cases: UseCases) -> ClearingRoomResponse:
        legs = tuple(
            NewRoomLeg(item.debtor, item.creditor, item.amount_cents) for item in payload.legs
        )
        room = use_cases.create_room(
            title=payload.title,
            category=payload.category,
            mode=payload.mode,
            original_cents=payload.original_cents,
            residual_cents=payload.residual_cents,
            saved_cents=payload.saved_cents,
            reduction_ratio=payload.reduction_ratio,
            legs=legs,
        )
        return ClearingRoomResponse.from_domain(room)

    @router.get("", summary="List recent clearing rooms")
    def list_rooms(use_cases: UseCases) -> list[ClearingRoomResponse]:
        return [ClearingRoomResponse.from_domain(room) for room in use_cases.list_rooms()]

    @router.get("/{room_id}", summary="Get a clearing room by ID")
    def get_room(room_id: str, use_cases: UseCases) -> ClearingRoomResponse:
        return ClearingRoomResponse.from_domain(use_cases.get_room(room_id))

    @router.post(
        "/{room_id}/legs/{leg_id}/charge",
        summary="Attach an issued charge to a clearing room leg",
    )
    def attach_leg_charge(
        room_id: str,
        leg_id: str,
        payload: AttachLegChargeRequest,
        use_cases: UseCases,
    ) -> ClearingRoomResponse:
        room = use_cases.attach_charge(
            room_id=room_id,
            leg_id=leg_id,
            charge_id=payload.charge_id,
            channel=payload.channel,
            external_id=payload.external_id,
            qr_string=payload.qr_string,
            payment_url=payload.payment_url,
            phone_masked=payload.phone_masked,
        )
        return ClearingRoomResponse.from_domain(room)

    @router.websocket("/{room_id}/ws")
    async def room_updates_ws(websocket: WebSocket, room_id: str) -> None:
        use_cases = provide_use_cases(websocket)
        event_subscriber = provide_event_subscriber(websocket)
        try:
            initial_room = use_cases.get_room(room_id)
        except ApplicationError:
            await websocket.close(code=1008)
            return

        await websocket.accept()
        await websocket.send_json(
            {
                "type": "room_snapshot",
                "room": ClearingRoomResponse.from_domain(initial_room).model_dump(mode="json"),
            }
        )

        loop = asyncio.get_running_loop()
        updates: asyncio.Queue[RoomUpdatedEvent] = asyncio.Queue()

        def on_room_updated(event: RoomUpdatedEvent) -> None:
            loop.call_soon_threadsafe(updates.put_nowait, event)

        unsubscribe = event_subscriber.subscribe(
            RoomUpdatedEvent,
            on_room_updated,
            routing_key=initial_room.room_id,
        )

        async def _reader() -> None:
            while True:
                text = await websocket.receive_text()
                if text == "ping":
                    await websocket.send_json({"type": "pong"})

        async def _writer() -> None:
            while True:
                event = await updates.get()
                latest = use_cases.get_room(initial_room.room_id)
                await websocket.send_json(
                    {
                        "type": "room_updated",
                        "reason": event.reason.value,
                        "room": ClearingRoomResponse.from_domain(latest).model_dump(mode="json"),
                    }
                )

        reader_task = asyncio.create_task(_reader())
        writer_task = asyncio.create_task(_writer())
        try:
            _done, pending = await asyncio.wait(
                {reader_task, writer_task},
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
        except WebSocketDisconnect:
            pass
        finally:
            unsubscribe()

    return router
