import asyncio
import logging
from collections.abc import Coroutine
from typing import override

import nats
from nats.aio.client import Client as NatsClient
from nats.aio.msg import Msg
from nats.js.api import RetentionPolicy, StorageType, StreamConfig
from nats.js.client import JetStreamContext
from nats.js.errors import NotFoundError as JetStreamNotFoundError

from salda.shared.adapters.event_codec import JsonEventCodec
from salda.shared.adapters.subscription_registry import EventSubscriptionRegistry
from salda.shared.application.event_catalog import (
    DeliveryMode,
    durable_event_routes,
    jetstream_stream_subjects,
    realtime_event_routes,
    resolve_route,
)
from salda.shared.application.events import (
    EventBusPort,
    EventCodecPort,
    EventHandler,
    UnsubscribeFn,
)
from salda.shared.domain.events import DomainEvent

logger = logging.getLogger(__name__)
_PUBLISH_TIMEOUT_SECONDS = 2.0


def _log_task_failure(task: asyncio.Task[None]) -> None:
    if task.cancelled():
        return
    error = task.exception()
    if error is not None:
        logger.error("Failed publishing domain event to NATS", exc_info=error)


class NatsJetStreamEventBus(EventBusPort):
    """Typed NATS JetStream + Core event bus driven by the shared event catalog."""

    def __init__(
        self,
        *,
        url: str,
        stream_name: str = "SALDA_PAYMENTS",
        codec: EventCodecPort | None = None,
    ) -> None:
        self._url = url
        self._stream_name = stream_name
        self._codec: EventCodecPort = codec or JsonEventCodec()
        self._registry = EventSubscriptionRegistry()
        self._client: NatsClient | None = None
        self._js: JetStreamContext | None = None
        self._loop: asyncio.AbstractEventLoop | None = None
        self._pending_tasks: set[asyncio.Task[None]] = set()

    async def start(self) -> None:
        self._loop = asyncio.get_running_loop()
        client = await nats.connect(
            servers=[self._url],
            name="salda-api",
            reconnect_time_wait=1,
            max_reconnect_attempts=10,
        )
        js = client.jetstream()
        config = StreamConfig(
            name=self._stream_name,
            subjects=jetstream_stream_subjects(),
            retention=RetentionPolicy.LIMITS,
            storage=StorageType.FILE,
            duplicate_window=300.0,
            max_msgs=10_000,
        )
        try:
            await js.stream_info(self._stream_name)
        except JetStreamNotFoundError:
            await js.add_stream(config)

        for route in durable_event_routes():
            await js.subscribe(
                route.subject,
                durable=route.durable_consumer,
                cb=self._handle_durable_message,
            )

        for route in realtime_event_routes():
            subject = route.wildcard_subject or route.subject
            await client.subscribe(subject, cb=self._handle_realtime_message)

        self._client = client
        self._js = js
        logger.info("Connected NATS JetStream stream=%s url=%s", self._stream_name, self._url)

    async def close(self) -> None:
        if self._pending_tasks:
            await asyncio.gather(*self._pending_tasks, return_exceptions=True)
            self._pending_tasks.clear()
        if self._client is not None:
            await self._client.drain()
            self._client = None
            self._js = None

    def _schedule_publish(
        self,
        loop: asyncio.AbstractEventLoop,
        coro: Coroutine[object, object, None],
    ) -> None:
        try:
            running = asyncio.get_running_loop()
        except RuntimeError:
            running = None

        if running is loop:
            task = loop.create_task(coro)
            self._pending_tasks.add(task)
            task.add_done_callback(self._pending_tasks.discard)
            task.add_done_callback(_log_task_failure)
            return

        future = asyncio.run_coroutine_threadsafe(coro, loop)
        future.result(timeout=_PUBLISH_TIMEOUT_SECONDS)

    async def _handle_durable_message(self, msg: Msg) -> None:
        try:
            event = self._codec.decode(msg.data)
            self._registry.dispatch(event)
            await msg.ack()
        except Exception:
            logger.exception("Failed processing JetStream event on subject=%s", msg.subject)

    async def _handle_realtime_message(self, msg: Msg) -> None:
        try:
            event = self._codec.decode(msg.data)
            self._registry.dispatch(event)
        except Exception:
            logger.exception("Failed processing NATS realtime event on subject=%s", msg.subject)

    @override
    def publish(self, event: DomainEvent) -> None:
        wire = self._codec.encode(event)
        route = resolve_route(event)
        loop = self._loop

        if route.delivery is DeliveryMode.JETSTREAM_DURABLE:
            js = self._js
            if js is not None and loop is not None and loop.is_running():
                headers = {"Nats-Msg-Id": wire.dedup_id} if wire.dedup_id is not None else None

                async def _publish_durable() -> None:
                    await js.publish(wire.subject, wire.payload, headers=headers)

                self._schedule_publish(loop, _publish_durable())
                return
        else:
            client = self._client
            if client is not None and loop is not None and loop.is_running():

                async def _publish_realtime() -> None:
                    await client.publish(wire.subject, wire.payload)

                self._schedule_publish(loop, _publish_realtime())
                return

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
