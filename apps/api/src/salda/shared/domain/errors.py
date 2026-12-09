class ApplicationError(Exception):
    def __init__(
        self, code: str, message: str, *, details: list[dict[str, str]] | None = None
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.details = details or []


class NotFoundError(ApplicationError):
    pass


class ConflictError(ApplicationError):
    pass


class UnauthorizedError(ApplicationError):
    pass


class UnavailableError(ApplicationError):
    pass


class ForbiddenError(ApplicationError):
    pass


class InvalidInputError(ApplicationError):
    pass


class UpstreamStateError(ApplicationError):
    pass
