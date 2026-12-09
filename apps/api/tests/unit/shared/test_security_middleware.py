from fastapi.testclient import TestClient

from salda.main import create_app


def test_owasp_security_headers_and_oversized_rejection() -> None:
    with TestClient(create_app()) as client:
        res = client.get("/api/payments/status")
        assert res.status_code == 200
        assert res.headers["x-content-type-options"] == "nosniff"
        assert res.headers["x-frame-options"] == "DENY"
        assert res.headers["cache-control"] == "no-store"

        huge = client.post(
            "/api/webhooks/pey",
            content=b"x" * 70_000,
            headers={"content-type": "application/json"},
        )
        assert huge.status_code == 413
