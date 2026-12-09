# Salda

Divide, compensa y cobra cuentas en México con **CoDi** a través del API de **pey**: salas en vivo, QR, Push al celular y links directos a cuenta. Sin comisión por terminal y sin custodia de fondos.

> Hackatón México 2026 · [edgonzalezg/salda](https://github.com/edgonzalezg/salda)

## Consola producto

La experiencia principal vive en **`/app`**:

| Módulo | Qué hace |
| --- | --- |
| Cobros | Salas compartibles con progreso en vivo |
| Dividir | Split grupal y netting de deudas cruzadas |
| Canales | QR CoDi · Push · Link vía pey |
| Resultados | Timeline de confirmaciones (webhooks firmados) |

Landing en `/`. Speech del pitch en `/speech`. Privacidad en `/privacy`. Sala pública en `/pay/{roomId}`.

La consola usa doble panel (trabajo + resultado), humo sutil de fondo y un tour contextual por módulo.

## Arranque local

```sh
cp .env.example .env   # llena PEY_API_KEY y secretos solo en el servidor

# API (FastAPI hexagonal)
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000

# Web (Astro + React)
cd apps/web
pnpm install
API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

Abre `http://127.0.0.1:5173/app`. Las credenciales pey nunca van al cliente.

Docker / Envoy: `infra/compose`.

## Backend (apps/api)

| | |
| --- | --- |
| Stack | Python ≥3.14 · FastAPI · uvicorn · uv · httpx · pydantic-settings · boto3 · nats-py |
| Orquestador | `create_app()` + lifespan (bus → payments → rooms). **No** Temporal/Celery |
| Event bus | `EventBusPort`: NATS JetStream + Core si `NATS_URL`; si no, `InMemoryEventBus` |
| Eventos | `ChargePaidEvent` → `salda.payments.paid` (JetStream durable `salda-rooms-reconciler`) → `RoomUseCases.on_charge_paid` → `RoomUpdatedEvent` → `salda.rooms.{id}` (Core) → WebSocket |
| Módulos | `payments` · `rooms` · `settlements` (hexagonal; import-linter) |

Detalle: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Diagramas de arquitectura

`python3 scripts/generate_architecture_diagrams.py` · también en `/speech`. Estilo: árboles jerárquicos, nodos redondeados, etiquetas en chips; **flechas rectas por defecto**, Bezier solo si la recta cruzaría un nodo.

| Diagrama | Archivo |
| --- | --- |
| System context (C4 L1) | [`docs/diagrams/context.svg`](docs/diagrams/context.svg) |
| Internal architecture (unificado: stack · módulos · NATS · rail) | [`docs/diagrams/internals.svg`](docs/diagrams/internals.svg) |
| Hexagonal map | [`docs/diagrams/hexagonal.svg`](docs/diagrams/hexagonal.svg) |
| CoDi issue + confirm | [`docs/diagrams/codi-flow.svg`](docs/diagrams/codi-flow.svg) |
| Settlement → clearing | [`docs/diagrams/settlement-flow.svg`](docs/diagrams/settlement-flow.svg) |

![System context](docs/diagrams/context.svg)

![Internal architecture](docs/diagrams/internals.svg)

![Hexagonal map](docs/diagrams/hexagonal.svg)

![CoDi pipeline](docs/diagrams/codi-flow.svg)

![Settlement clearing](docs/diagrams/settlement-flow.svg)

## Documentación

- [Producto](PRODUCT.md)
- [Arquitectura y diagramas](docs/ARCHITECTURE.md) · [SVGs](docs/diagrams/)
- [Pruebas técnicas](docs/TESTING.md)
- [Paquete de entrega](docs/SUBMISSION.md)
- [Speech](docs/SPEECH.md) · página web: `/speech`

## Calidad

CI liviano en GitHub Actions (`.github/workflows/ci.yml`): `ruff` + `pytest` en API, `astro check` + `build` en web.

```sh
make check          # lint + tests locales
make test           # pytest API
cd apps/web && pnpm run check && pnpm run build
```

## Stack

- **Web**: Astro 7, React 19, GSAP, Three.js / OGL, feature folders + Atomic Design.
- **API**: FastAPI, hexagonal (payments / rooms / settlements), webhooks firmados.
- **Pagos**: pey → Banxico CoDi / SPEI. Solo cobro live (sin simulación local).

## Licencia

[MIT](LICENSE).
