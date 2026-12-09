import httpx

from salda.config.settings import PeySettings
from salda.shared.domain.errors import (
    ConflictError,
    InvalidInputError,
    NotFoundError,
    UnauthorizedError,
    UnavailableError,
    UpstreamStateError,
)


class PeyHttpTransport:
    """Authenticated HTTP transport and upstream error translator for api.pey.mx."""

    def __init__(self, settings: PeySettings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    def _headers(self) -> dict[str, str]:
        assert self._settings.api_key is not None
        return {
            "Authorization": f"Bearer {self._settings.api_key.get_secret_value()}",
            "Content-Type": "application/json",
            "User-Agent": "Salda/0.2",
        }

    def _url(self, path: str) -> str:
        return f"{str(self._settings.api_base_url).rstrip('/')}{path}"

    async def request(
        self, method: str, path: str, body: dict[str, object] | None = None
    ) -> dict[str, object]:
        try:
            response = await self._client.request(
                method,
                self._url(path),
                headers=self._headers(),
                json=body,
                timeout=self._settings.timeout_seconds,
            )
        except httpx.HTTPError as error:
            raise UnavailableError("pey_unreachable", "Could not reach api.pey.mx") from error

        if 200 <= response.status_code < 300:
            data = response.json()
            if isinstance(data, dict):
                return {str(k): v for k, v in data.items()}
            return {"data": data}

        self._raise_upstream(response)
        raise AssertionError("unreachable")

    @staticmethod
    def _raise_upstream(response: httpx.Response) -> None:
        raw_message = f"pey API returned {response.status_code}"
        raw_type = "UPSTREAM_ERROR"
        request_id = ""
        try:
            body = response.json()
            err = body.get("error", {}) if isinstance(body, dict) else {}
            if isinstance(err, dict):
                raw_message = str(err.get("message") or raw_message)
                raw_type = str(err.get("type") or raw_type)
                request_id = str(err.get("requestId") or "")
        except ValueError:
            pass

        details = [{"field": "pey_type", "code": raw_type, "message": raw_message}]
        if request_id:
            details.append({"field": "requestId", "code": "trace", "message": request_id})

        lower = raw_message.lower()
        if "codi enabled" in lower:
            raise UpstreamStateError("pey_codi_not_enabled", raw_message, details=details)
        if "no payment methods" in lower:
            raise UpstreamStateError("pey_no_payment_methods", raw_message, details=details)
        if response.status_code == 401 or raw_type == "AUTH_ERROR":
            raise UnauthorizedError("pey_auth_error", raw_message, details=details)
        if response.status_code == 404:
            raise NotFoundError("pey_not_found", raw_message, details=details)
        if response.status_code == 409:
            raise ConflictError("pey_conflict", raw_message, details=details)
        if response.status_code == 429:
            raise UnavailableError("pey_rate_limited", raw_message, details=details)
        if response.status_code >= 500:
            raise UnavailableError("pey_service_unavailable", raw_message, details=details)
        raise InvalidInputError("pey_rejected_request", raw_message, details=details)
