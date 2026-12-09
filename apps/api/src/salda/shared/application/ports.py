from typing import Protocol


class ReadinessProbePort(Protocol):
    def check_ready(self) -> None: ...
