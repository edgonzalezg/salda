from collections.abc import Callable
from threading import Lock

from salda.shared.application.event_catalog import (
    resolve_event_type,
    resolve_event_type_for_class,
    resolve_routing_key,
)
from salda.shared.application.events import EventHandler, UnsubscribeFn
from salda.shared.domain.events import DomainEvent, EventType

type _EnvelopeHandler = Callable[[DomainEvent], None]
type _SubscriptionKey = tuple[EventType, str | None]


class EventSubscriptionRegistry:
    """Thread-safe typed subscription table shared by in-memory and NATS buses."""

    def __init__(self) -> None:
        self._lock = Lock()
        self._handlers: dict[_SubscriptionKey, list[_EnvelopeHandler]] = {}

    def register[E: DomainEvent](
        self,
        event_type: type[E],
        handler: EventHandler[E],
        *,
        routing_key: str | None = None,
    ) -> UnsubscribeFn:
        topic = resolve_event_type_for_class(event_type)
        key: _SubscriptionKey = (topic, routing_key)

        def typed_dispatch(event: DomainEvent) -> None:
            if isinstance(event, event_type):
                handler(event)

        with self._lock:
            self._handlers.setdefault(key, []).append(typed_dispatch)

        def unsubscribe() -> None:
            with self._lock:
                bucket = self._handlers.get(key)
                if bucket is None:
                    return
                if typed_dispatch in bucket:
                    bucket.remove(typed_dispatch)
                if not bucket:
                    self._handlers.pop(key, None)

        return unsubscribe

    def dispatch(self, event: DomainEvent) -> None:
        topic = resolve_event_type(event)
        routing_key = resolve_routing_key(event)
        with self._lock:
            listeners: list[_EnvelopeHandler] = list(self._handlers.get((topic, None), ()))
            if routing_key is not None:
                listeners.extend(self._handlers.get((topic, routing_key), ()))
        for listener in listeners:
            listener(event)
