from typing import Protocol


class WebhookVerifierPort(Protocol):
    def verify(self, *, raw_body: bytes, headers: dict[str, str]) -> bool: ...
