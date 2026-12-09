import json
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import Response
from starlette.exceptions import HTTPException

from salda.shared.domain.errors import (
    ApplicationError,
    ConflictError,
    ForbiddenError,
    InvalidInputError,
    NotFoundError,
    UnauthorizedError,
    UnavailableError,
    UpstreamStateError,
)

STATUS_BY_ERROR: dict[type[ApplicationError], HTTPStatus] = {
    NotFoundError: HTTPStatus.NOT_FOUND,
    ConflictError: HTTPStatus.CONFLICT,
    ForbiddenError: HTTPStatus.FORBIDDEN,
    UnauthorizedError: HTTPStatus.UNAUTHORIZED,
    UnavailableError: HTTPStatus.SERVICE_UNAVAILABLE,
    InvalidInputError: HTTPStatus.UNPROCESSABLE_CONTENT,
    UpstreamStateError: HTTPStatus.BAD_REQUEST,
}


def error_response(
    status: int,
    code: str,
    message: str,
    details: list[dict[str, str]] | None = None,
) -> Response:
    payload = {"error": {"code": code, "message": message, "details": details or []}}
    return Response(json.dumps(payload), status, media_type="application/json")


async def handle_application_error(_: Request, error: Exception) -> Response:
    assert isinstance(error, ApplicationError)
    status = STATUS_BY_ERROR.get(type(error), HTTPStatus.BAD_REQUEST)
    return error_response(status, error.code, error.message, error.details)


async def handle_http_error(_: Request, error: Exception) -> Response:
    assert isinstance(error, HTTPException)
    status = HTTPStatus(error.status_code)
    return error_response(status, status.name.lower(), error.detail or status.phrase)


async def handle_validation_error(_: Request, error: Exception) -> Response:
    assert isinstance(error, RequestValidationError)
    details = [
        {
            "code": item["type"],
            "field": ".".join(str(part) for part in item["loc"]),
            "message": item["msg"],
        }
        for item in error.errors()
    ]
    return error_response(
        HTTPStatus.UNPROCESSABLE_CONTENT,
        "validation_failed",
        "Request payload is not valid",
        details,
    )


def register_error_handlers(app: FastAPI) -> None:
    for error_type in STATUS_BY_ERROR:
        app.add_exception_handler(error_type, handle_application_error)
    app.add_exception_handler(HTTPException, handle_http_error)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
