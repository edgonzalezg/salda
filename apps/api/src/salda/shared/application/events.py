from collections.abc import Callable
from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from salda.shared.domain.events import DomainEvent, EventType

type EventHandler[E: DomainEvent] = Callable[[E], None]
type UnsubscribeFn = Callable[[], None]


@dataclass(frozen=True, slots=True)
class WireEvent:
    event_type: EventType
    subject: str
    payload: bytes
    dedup_id: str | None = None


@runtime_checkable
class EventCodecPort(Protocol):
    def encode(self, event: DomainEvent) -> WireEvent: ...
    def decode(self, payload: bytes) -> DomainEvent: ...


@runtime_checkable
class EventPublisherPort(Protocol):
    def publish(self, event: DomainEvent) -> None: ...


@runtime_checkable
class EventSubscriberPort(Protocol):
    def subscribe[E: DomainEvent](
        self,
        event_type: type[E],
        handler: EventHandler[E],
        *,
        routing_key: str | None = None,
    ) -> UnsubscribeFn: ...


@runtime_checkable
class EventBusPort(EventPublisherPort, EventSubscriberPort, Protocol):
    """Typed publish/subscribe port for cross-context domain events."""
