from collections import OrderedDict
from threading import Lock
from typing import override

from salda.modules.rooms.application.ports.repository import RoomRepositoryPort
from salda.modules.rooms.domain.room import ClearingRoom


class MemoryRoomRepository(RoomRepositoryPort):
    """Thread-safe in-memory clearing room repository bounded to max_rooms."""

    def __init__(self, *, max_rooms: int = 200) -> None:
        self._lock = Lock()
        self._max_rooms = max_rooms
        self._rooms: OrderedDict[str, ClearingRoom] = OrderedDict()
        self._charge_to_room: dict[str, str] = {}

    def _unindex_charges(self, room: ClearingRoom) -> None:
        for leg in room.legs:
            if (
                leg.charge_id is not None
                and self._charge_to_room.get(leg.charge_id) == room.room_id
            ):
                del self._charge_to_room[leg.charge_id]

    @override
    def save(self, room: ClearingRoom) -> None:
        with self._lock:
            previous = self._rooms.get(room.room_id)
            if previous is not None:
                self._unindex_charges(previous)
            elif len(self._rooms) >= self._max_rooms:
                _, evicted = self._rooms.popitem(last=False)
                self._unindex_charges(evicted)
            self._rooms[room.room_id] = room
            for leg in room.legs:
                if leg.charge_id is not None:
                    self._charge_to_room[leg.charge_id] = room.room_id

    @override
    def get(self, room_id: str) -> ClearingRoom | None:
        with self._lock:
            return self._rooms.get(room_id)

    @override
    def list_recent(self, limit: int = 25) -> list[ClearingRoom]:
        with self._lock:
            ordered = sorted(self._rooms.values(), key=lambda room: room.created_at, reverse=True)
            return ordered[:limit]

    @override
    def find_by_charge_id(self, charge_id: str) -> ClearingRoom | None:
        with self._lock:
            room_id = self._charge_to_room.get(charge_id)
            return self._rooms.get(room_id) if room_id is not None else None
