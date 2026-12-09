from typing import override

from fastapi import Request
from fastapi.responses import Response
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.types import ASGIApp

from salda.shared.entrypoints.errors import error_response
from salda.shared.entrypoints.rate_limit import SlidingWindowLimiter

MAX_API_BODY_BYTES = 131_072
MAX_WEBHOOK_BODY_BYTES = 65_536


class SecurityMiddleware(BaseHTTPMiddleware):
    """Applies OWASP response headers, request body limits, and per-IP rate limiting."""

    def __init__(self, app: ASGIApp, *, enable_rate_limit: bool = True) -> None:
        super().__init__(app)
        self._enable_rate_limit = enable_rate_limit
        self._general_limiter = SlidingWindowLimiter(max_requests=90, window_seconds=60)
        self._mutation_limiter = SlidingWindowLimiter(max_requests=25, window_seconds=60)
        self._webhook_limiter = SlidingWindowLimiter(max_requests=40, window_seconds=60)

    @override
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        path = request.url.path
        content_length = request.headers.get("content-length")
        limit_bytes = (
            MAX_WEBHOOK_BODY_BYTES if path.startswith("/api/webhooks/") else MAX_API_BODY_BYTES
        )
        if (
            content_length is not None
            and content_length.isdigit()
            and int(content_length) > limit_bytes
        ):
            return error_response(413, "payload_too_large", "Request body exceeds maximum size")

        if self._enable_rate_limit and path.startswith("/api/"):
            client_ip = request.client.host if request.client else "unknown"
            if path.startswith("/api/webhooks/"):
                allowed, retry_after = self._webhook_limiter.check(f"wh:{client_ip}")
            elif request.method in {"POST", "PUT", "PATCH", "DELETE"}:
                allowed, retry_after = self._mutation_limiter.check(f"mut:{client_ip}")
            else:
                allowed, retry_after = self._general_limiter.check(f"get:{client_ip}")
            if not allowed:
                resp = error_response(429, "rate_limited", "Too many requests; retry later")
                resp.headers["Retry-After"] = str(retry_after)
                return self._apply_headers(resp, path)

        response = await call_next(request)
        return self._apply_headers(response, path)

    @staticmethod
    def _apply_headers(response: Response, path: str) -> Response:
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=(), payment=()"
        )
        if path.startswith(("/api/payments/", "/api/webhooks/")):
            response.headers["Cache-Control"] = "no-store"
            response.headers["Pragma"] = "no-cache"
        return response
