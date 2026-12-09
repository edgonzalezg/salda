import re
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from salda.main import create_app
from salda.modules.rooms.adapters.memory import MemoryRoomRepository
from salda.modules.rooms.application.use_cases import RoomUseCases
from salda.modules.rooms.domain.room import NewRoomLeg, RoomLegStatus, RoomStatus
from salda.shared.domain.errors import ConflictError, InvalidInputError, NotFoundError

ROOM_ID_RE = re.compile(r"^SAL-[A-Z0-9]{6}$")


def test_clearing_room_lifecycle_through_event_bus() -> None:
    with TestClient(create_app()) as client:
        create_res = client.post(
            "/api/rooms",
            json={
                "title": "Ciclo Proveedores Mayo",
                "category": "suppliers",
                "mode": "simulation",
                "original_cents": 60_000,
                "residual_cents": 25_000,
                "saved_cents": 35_000,
                "reduction_ratio": 0.5833,
                "legs": [
                    {"debtor": "Cafe Centro", "creditor": "Molino Norte", "amount_cents": 15_000},
                    {"debtor": "Tostadora Sur", "creditor": "Molino Norte", "amount_cents": 10_000},
                ],
            },
        )
        assert create_res.status_code == 201
        room = create_res.json()
        room_id = room["room_id"]
        assert ROOM_ID_RE.fullmatch(room_id)
        assert room["status"] == RoomStatus.OPEN
        assert room["paid_cents"] == 0
        assert room["paid_count"] == 0
        assert room["total_count"] == 2
        assert room["progress_ratio"] == 0.0
        datetime.fromisoformat(room["created_at"])
        assert [leg["status"] for leg in room["legs"]] == [
            RoomLegStatus.PENDING,
            RoomLegStatus.PENDING,
        ]

        list_res = client.get("/api/rooms")
        assert list_res.status_code == 200
        assert any(item["room_id"] == room_id for item in list_res.json())

        leg_one_id = room["legs"][0]["leg_id"]
        leg_two_id = room["legs"][1]["leg_id"]

        qr_res = client.post(
            "/api/payments/codi/qr",
            json={
                "amount_mxn": "150.00",
                "concept": "Leg 1 clearing",
                "mode": "simulation",
            },
        )
        assert qr_res.status_code == 201
        qr_charge = qr_res.json()

        attach_one = client.post(
            f"/api/rooms/{room_id}/legs/{leg_one_id}/charge",
            json={
                "charge_id": qr_charge["id"],
                "channel": qr_charge["channel"],
                "external_id": qr_charge["external_id"],
                "qr_string": qr_charge["qr_string"],
            },
        )
        assert attach_one.status_code == 200
        attached_one = attach_one.json()
        assert attached_one["status"] == RoomStatus.OPEN
        assert attached_one["legs"][0]["status"] == RoomLegStatus.ISSUED
        assert attached_one["legs"][0]["charge_id"] == qr_charge["id"]
        assert attached_one["legs"][1]["status"] == RoomLegStatus.PENDING

        sim_one = client.post("/api/webhooks/pey/simulate", json={"charge_id": qr_charge["id"]})
        assert sim_one.status_code == 200

        after_one = client.get(f"/api/rooms/{room_id}")
        assert after_one.status_code == 200
        partial_room = after_one.json()
        assert partial_room["status"] == RoomStatus.PARTIAL
        assert partial_room["paid_count"] == 1
        assert partial_room["total_count"] == 2
        assert partial_room["paid_cents"] == 15_000
        assert partial_room["progress_ratio"] == 0.6
        assert partial_room["legs"][0]["status"] == RoomLegStatus.PAID
        assert partial_room["legs"][0]["paid_at"] is not None
        assert partial_room["legs"][1]["status"] == RoomLegStatus.PENDING

        reattach_paid = client.post(
            f"/api/rooms/{room_id}/legs/{leg_one_id}/charge",
            json={
                "charge_id": "chg_extra123",
                "channel": "codi_qr",
                "external_id": "ext_extra123",
            },
        )
        assert reattach_paid.status_code == 409

        push_res = client.post(
            "/api/payments/codi/push",
            json={
                "amount_mxn": "100.00",
                "phone_number": "5512345678",
                "concept": "Leg 2 clearing",
                "mode": "simulation",
            },
        )
        assert push_res.status_code == 200
        push_charge = push_res.json()

        attach_two = client.post(
            f"/api/rooms/{room_id}/legs/{leg_two_id}/charge",
            json={
                "charge_id": push_charge["id"],
                "channel": push_charge["channel"],
                "external_id": push_charge["external_id"],
                "phone_masked": push_charge["phone_number_masked"],
            },
        )
        assert attach_two.status_code == 200
        attached_two = attach_two.json()
        assert attached_two["legs"][1]["status"] == RoomLegStatus.ISSUED
        assert attached_two["legs"][1]["phone_masked"] == "••••••5678"
        assert "5512345678" not in attach_two.text

        sim_two = client.post("/api/webhooks/pey/simulate", json={"charge_id": push_charge["id"]})
        assert sim_two.status_code == 200

        after_two = client.get(f"/api/rooms/{room_id}")
        assert after_two.status_code == 200
        settled_room = after_two.json()
        assert settled_room["status"] == RoomStatus.SETTLED
        assert settled_room["paid_count"] == 2
        assert settled_room["total_count"] == 2
        assert settled_room["paid_cents"] == 25_000
        assert settled_room["progress_ratio"] == 1.0
        assert [leg["status"] for leg in settled_room["legs"]] == [
            RoomLegStatus.PAID,
            RoomLegStatus.PAID,
        ]

        assert client.get("/api/rooms/bad-id").status_code == 422
        assert client.get("/api/rooms/SAL-ZZZZZZ").status_code == 404


def test_room_validation_pii_sanitization_and_bounded_memory() -> None:
    repo = MemoryRoomRepository(max_rooms=2)
    use_cases = RoomUseCases(repo)

    with pytest.raises(InvalidInputError):
        use_cases.create_room(
            title="Empty",
            category="group",
            mode="simulation",
            original_cents=1000,
            residual_cents=1000,
            saved_cents=0,
            reduction_ratio=0.0,
            legs=(),
        )

    with pytest.raises(InvalidInputError):
        use_cases.create_room(
            title="Zero amount",
            category="group",
            mode="simulation",
            original_cents=1000,
            residual_cents=1000,
            saved_cents=0,
            reduction_ratio=0.0,
            legs=(NewRoomLeg("Ana", "Luis", 0),),
        )

    with pytest.raises(InvalidInputError):
        use_cases.get_room("bad-room-id")

    with pytest.raises(NotFoundError):
        use_cases.get_room("SAL-ZZZZZZ")

    first = use_cases.create_room(
        title="Room 1",
        category="group",
        mode="simulation",
        original_cents=5000,
        residual_cents=5000,
        saved_cents=0,
        reduction_ratio=0.0,
        legs=(NewRoomLeg("Ana", "Luis", 5000),),
    )
    first_attached = use_cases.attach_charge(
        room_id=first.room_id,
        leg_id=first.legs[0].leg_id,
        charge_id="chg_first",
        channel="codi_push",
        external_id="ext_first",
        phone_masked="5599887766",
    )
    assert first_attached.legs[0].phone_masked == "••••••7766"
    assert "5599887766" not in repr(first_attached)

    second = use_cases.create_room(
        title="Room 2",
        category="group",
        mode="simulation",
        original_cents=3000,
        residual_cents=3000,
        saved_cents=0,
        reduction_ratio=0.0,
        legs=(NewRoomLeg("Luis", "Mia", 3000),),
    )
    with pytest.raises(ConflictError):
        use_cases.attach_charge(
            room_id=second.room_id,
            leg_id=second.legs[0].leg_id,
            charge_id="chg_first",
            channel="codi_qr",
            external_id="ext_dup",
        )

    third = use_cases.create_room(
        title="Room 3",
        category="group",
        mode="simulation",
        original_cents=2000,
        residual_cents=2000,
        saved_cents=0,
        reduction_ratio=0.0,
        legs=(NewRoomLeg("Mia", "Ana", 2000),),
    )
    assert repo.get(first.room_id) is None
    assert repo.find_by_charge_id("chg_first") is None
    assert repo.get(second.room_id) is not None
    assert repo.get(third.room_id) is not None


def test_clearing_room_websocket_pushes_snapshot_and_live_updates() -> None:
    with TestClient(create_app()) as client:
        create_res = client.post(
            "/api/rooms",
            json={
                "title": "Cena Roma Norte",
                "category": "friends",
                "mode": "simulation",
                "original_cents": 40_000,
                "residual_cents": 20_000,
                "saved_cents": 20_000,
                "reduction_ratio": 0.5,
                "legs": [
                    {"debtor": "Sofia", "creditor": "Mateo", "amount_cents": 20_000},
                ],
            },
        )
        assert create_res.status_code == 201
        room = create_res.json()
        room_id = room["room_id"]
        leg_id = room["legs"][0]["leg_id"]

        with client.websocket_connect(f"/api/rooms/{room_id}/ws") as ws:
            snapshot = ws.receive_json()
            assert snapshot["type"] == "room_snapshot"
            assert snapshot["room"]["room_id"] == room_id
            assert snapshot["room"]["status"] == RoomStatus.OPEN

            ws.send_text("ping")
            assert ws.receive_json() == {"type": "pong"}

            qr_res = client.post(
                "/api/payments/codi/qr",
                json={
                    "amount_mxn": "200.00",
                    "concept": "Cena Roma Norte",
                    "mode": "simulation",
                },
            )
            assert qr_res.status_code == 201
            charge = qr_res.json()

            attach_res = client.post(
                f"/api/rooms/{room_id}/legs/{leg_id}/charge",
                json={
                    "charge_id": charge["id"],
                    "channel": charge["channel"],
                    "external_id": charge["external_id"],
                    "qr_string": charge["qr_string"],
                },
            )
            assert attach_res.status_code == 200

            attached_msg = ws.receive_json()
            assert attached_msg["type"] == "room_updated"
            assert attached_msg["reason"] == "charge_attached"
            assert attached_msg["room"]["legs"][0]["status"] == RoomLegStatus.ISSUED

            sim_res = client.post("/api/webhooks/pey/simulate", json={"charge_id": charge["id"]})
            assert sim_res.status_code == 200

            paid_msg = ws.receive_json()
            assert paid_msg["type"] == "room_updated"
            assert paid_msg["reason"] == "leg_paid"
            assert paid_msg["room"]["status"] == RoomStatus.SETTLED
            assert paid_msg["room"]["progress_ratio"] == 1.0
            assert paid_msg["room"]["legs"][0]["status"] == RoomLegStatus.PAID
