from typing import override

from salda.shared.adapters.subscription_registry import EventSubscriptionRegistry
from salda.shared.application.events import EventBusPort, EventHandler, UnsubscribeFn
from salda.shared.domain.events import DomainEvent


class InMemoryEventBus(EventBusPort):
    """Thread-safe in-memory typed event bus for tests and single-node fallback."""

    def __init__(self) -> None:
        self._registry = EventSubscriptionRegistry()

    @override
    def publish(self, event: DomainEvent) -> None:
        self._registry.dispatch(event)

    @override
    def subscribe[E: DomainEvent](
        self,
        event_type: type[E],
        handler: EventHandler[E],
        *,
        routing_key: str | None = None,
    ) -> UnsubscribeFn:
        return self._registry.register(event_type, handler, routing_key=routing_key)
