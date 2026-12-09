# Salda

Divide, compensa y cobra cuentas en México con **CoDi** a través del API de **pey**: salas en vivo, QR, Push y links directos a cuenta. Sin comisión por terminal y sin custodia de fondos.

> Hackatón México 2026 · [edgonzalezg/salda](https://github.com/edgonzalezg/salda)

## Demo Pública

**https://salda.edggdev.cloud** — enlace de entrega (sección 10). Sin login.

| Ruta | Contenido |
| --- | --- |
| `/` | Landing |
| `/app` | Consola producto |
| `/pay/{roomId}` | Sala pública |
| `/speech` | Pitch + diagramas |
| `/privacy` | Aviso LFPDPPP |

Paquete de entrega: [`docs/SUBMISSION.md`](docs/SUBMISSION.md).

## Consola (`/app`)

| Módulo | Qué hace |
| --- | --- |
| Cobros | Salas compartibles con progreso en vivo |
| Dividir | Split grupal y netting de deudas cruzadas |
| Canales | QR CoDi · Push · Link vía pey (`live`) |
| Resultados | Timeline de confirmaciones (webhooks firmados) |

## Arranque local

```sh
cp .env.example .env   # PEY_API_KEY y secretos solo en el servidor

# API (FastAPI hexagonal)
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000

# Web (Astro + React)
cd apps/web
pnpm install
API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

Abre `http://127.0.0.1:5173/app`. Credenciales pey nunca van al cliente.

Stack Docker: `compose.yaml` (producción) · `infra/compose/compose.yaml` (local).

## Backend (`apps/api`)

| | |
| --- | --- |
| Stack | Python ≥3.14 · FastAPI · uvicorn · uv · httpx · pydantic-settings · boto3 · nats-py |
| Orquestador | `create_app()` + lifespan (bus → payments → rooms). **No** Temporal/Celery |
| Event bus | `EventBusPort`: NATS JetStream + Core si `NATS_URL`; si no, `InMemoryEventBus` |
| Eventos | `ChargePaidEvent` → `salda.payments.paid` → rooms → `salda.rooms.{id}` → WebSocket |
| Módulos | `payments` · `rooms` · `settlements` (hexagonal; import-linter) |

Detalle: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Diagramas

También en `/speech`. Árboles jerárquicos, chips en etiquetas; flechas rectas por defecto.

| Diagrama | Archivo |
| --- | --- |
| System context (C4 L1) | [`docs/diagrams/context.svg`](docs/diagrams/context.svg) |
| Internal architecture | [`docs/diagrams/internals.svg`](docs/diagrams/internals.svg) |
| Hexagonal map | [`docs/diagrams/hexagonal.svg`](docs/diagrams/hexagonal.svg) |
| CoDi issue + confirm | [`docs/diagrams/codi-flow.svg`](docs/diagrams/codi-flow.svg) |
| Settlement → clearing | [`docs/diagrams/settlement-flow.svg`](docs/diagrams/settlement-flow.svg) |

![System context](docs/diagrams/context.svg)

![Internal architecture](docs/diagrams/internals.svg)

![Hexagonal map](docs/diagrams/hexagonal.svg)

![CoDi pipeline](docs/diagrams/codi-flow.svg)

![Settlement clearing](docs/diagrams/settlement-flow.svg)

## Documentación

- [Entrega / Portal](docs/SUBMISSION.md)
- [Producto](PRODUCT.md)
- [Arquitectura](docs/ARCHITECTURE.md) · [SVGs](docs/diagrams/)
- [Pruebas](docs/TESTING.md)
- [Speech](docs/SPEECH.md)

## Calidad

CI: `.github/workflows/ci.yml` (`ruff` + `pytest` API; `astro check` + `build` web).

```sh
make check
make test
cd apps/web && pnpm run check && pnpm run build
```

## Stack

- **Web:** Astro 7, React 19, GSAP, Three.js / OGL — feature folders + Atomic Design.
- **API:** FastAPI hexagonal; webhooks firmados; cobros consola en `live` únicamente.
- **Pagos:** pey → Banxico CoDi / SPEI.

## Licencia

[MIT](LICENSE).
