# Arquitectura técnica · Salda

Monorepo: `apps/web` (Astro + React) y `apps/api` (FastAPI hexagonal) integrado con pey para Mensajes de Cobro CoDi (QR, Push, Link).

Diagramas: `docs/diagrams/` (árboles jerárquicos, nodos redondeados, chips en etiquetas; conectores rectos por defecto, Bezier solo si hace falta). Regenerar: `python3 scripts/generate_architecture_diagrams.py`.

## System context (C4 L1)

![System context](diagrams/context.svg)

Operador y participante hablan con Salda por HTTPS; Salda emite cobros vía `PeyGatewayPort` → `api.pey.mx`; Banxico/SPEI liquida banco→banco; Standard Webhooks confirman el cargo.

## Internal architecture (mapa único)

![Internal architecture](diagrams/internals.svg)

Un solo diagrama cubre organización del monorepo, actores/clientes, stack, orquestador, módulos y messaging NATS integrado al flujo (no hay diagramas separados de NATS ni de errores).

### Stack

| Pieza | Tecnología |
| --- | --- |
| Runtime | Python ≥3.14, empaquetado con `uv` |
| HTTP | FastAPI + uvicorn |
| Config | pydantic-settings (`PEY_*`, `NATS_*`, storage) |
| HTTP client | httpx (`PeyHttpTransport`) |
| Object storage | boto3 (snapshots opcionales del ledger) |
| Event bus | `nats-py` → NATS JetStream + Core; fallback in-memory |
| Infra local | `infra/compose` · imagen `nats:2.12-alpine` · `NATS_URL=nats://nats:4222` |

### Orquestador

No hay Temporal, Celery ni workers aparte:

1. `salda.main:create_app()` — composition root.
2. `lifespan` anida `event_bus_lifespan` → `payments_lifespan` → `rooms_lifespan`.
3. `modules/*/bootstrap/providers.py` cablea ports → adapters.
4. Cross-context vía `EventBusPort` (import-linter: bounded contexts independientes).

### NATS (integrado en el flujo)

| Modo | Subject / consumer | Rol |
| --- | --- | --- |
| JetStream durable | `salda.payments.paid` · consumer `salda-rooms-reconciler` | `WebhookUseCases` → `ChargePaidEvent` → `RoomUseCases.on_charge_paid` |
| Core realtime | `salda.rooms.{room_id}` · wildcard `salda.rooms.*` | `RoomUpdatedEvent` → WebSocket |
| Stream | `SALDA_PAYMENTS` · `salda.payments.*` | dedup `Nats-Msg-Id` / ventana 300s |

`settlements` no publica ni consume el bus: solo HTTP sync. Sin `NATS_URL` → `InMemoryEventBus`, mismo `EventBusPort`.

E2E: pey webhook → ChargePaid (JetStream) → rooms → RoomUpdated (Core) → WS · SPEI fuera de Salda.

## Hexagonal map

![Hexagonal map](diagrams/hexagonal.svg)

`entrypoints/` → `application/` → `domain/` · adapters implementan `application/ports/`. Wiring en `bootstrap/providers.py`.

## CoDi issue + confirm

![CoDi pipeline](diagrams/codi-flow.svg)

`POST /payments/codi/*` → `CodiUseCases` → `PeyGatewayAdapter` → Banxico → webhook HMAC → ledger / room.

## Settlement → clearing

![Settlement clearing](diagrams/settlement-flow.svg)

`Obligation` → optimizer/splitter → `SettlementPlan` → `ClearingRoom` + legs → CoDi residual → SETTLED.

## Capas web

- Atomic Design + feature folders (`payments`, `rooms`, `settlements`, …).
- Consola `/app` · speech `/speech` · sala pública `/pay/:roomId`.

## Seguridad

- Sin custodia de fondos.
- Webhooks fall-closed sin secreto.
- PII minimizada; credenciales pey solo en `apps/api`.

## Infra

- Compose: `infra/compose/compose.yaml` (gateway Envoy · NATS · api · web).
- Dockerfiles de build: `apps/api/Dockerfile` y `apps/web/Dockerfile` (context = cada app; requisito Openship/Compose).
- Copias de referencia: `infra/docker/{api,web}/`.
- Demo Pública: `https://salda.edggdev.cloud` (gateway expuesto vía Openship → puerto 8080).
- NATS en compose cuando se necesita bus durable/realtime; sin `NATS_URL` → in-memory.
- Health: web `/health`; gateway `/health` · `/ready`.
