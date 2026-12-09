# Salda

[![Hackatón México 2026](https://img.shields.io/badge/Hackatón_México-2026-E85D04?style=flat-square)](https://hackatonmexico.com/reglas)
[![Demo](https://img.shields.io/badge/Demo-salda.edggdev.cloud-0E0C0B?style=flat-square&logo=cloudflare)](https://salda.edggdev.cloud)
[![Repo](https://img.shields.io/badge/GitHub-edgonzalezg%2Fsalda-181717?style=flat-square&logo=github)](https://github.com/edgonzalezg/salda)
[![Stack](https://img.shields.io/badge/Astro_7_+_FastAPI-hexagonal-3B82F6?style=flat-square)](docs/ARCHITECTURE.md)

Divide, compensa y cobra cuentas en México con **CoDi** vía el API de **pey**: salas en vivo, QR, Push y links. Sin comisión por terminal y sin custodia de fondos.

> **Demo Pública (entrega §10):** https://salda.edggdev.cloud — sin login.

---

## Contenido

- [Demo](#demo)
- [Consola](#consola-app)
- [Documentación](#documentación)
- [Arranque](#arranque)
- [Docker](#docker)
- [Backend](#backend-appsapi)
- [Diagramas](#diagramas)
- [Calidad](#calidad)
- [Licencia](#licencia)

---

## Demo

| Ruta | Contenido |
| --- | --- |
| [`/`](https://salda.edggdev.cloud/) | Landing |
| [`/app`](https://salda.edggdev.cloud/app) | Consola producto |
| [`/pay/{roomId}`](https://salda.edggdev.cloud/) | Sala pública |
| [`/speech`](https://salda.edggdev.cloud/speech) | Pitch + diagramas |
| [`/privacy`](https://salda.edggdev.cloud/privacy) | Aviso LFPDPPP |
| [`/health`](https://salda.edggdev.cloud/health) | Healthcheck |

Paquete Portal → [`docs/SUBMISSION.md`](docs/SUBMISSION.md) · Cumplimiento reglas → [`docs/RULES.md`](docs/RULES.md)

---

## Consola (`/app`)

| Módulo | Qué hace |
| --- | --- |
| **Cobros** | Salas compartibles con progreso en vivo |
| **Dividir** | Split grupal y netting de deudas cruzadas |
| **Canales** | QR CoDi · Push · Link (`live` → pey) |
| **Resultados** | Timeline / webhooks firmados |

---

## Documentación

| Doc | Para |
| --- | --- |
| [docs/README.md](docs/README.md) | Índice del corpus |
| [docs/SUBMISSION.md](docs/SUBMISSION.md) | Entrega Portal (§10) |
| [docs/RULES.md](docs/RULES.md) | Matriz vs reglas oficiales |
| [docs/DOCKER.md](docs/DOCKER.md) | Compose, imágenes, deploy |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Hexagonal · NATS · Envoy |
| [docs/TESTING.md](docs/TESTING.md) | Jurado + suite |
| [docs/SPEECH.md](docs/SPEECH.md) | Guion ≤ 3 min |
| [PRODUCT.md](PRODUCT.md) | Intención de producto |

---

## Arranque

```bash
cp .env.example .env   # PEY_API_KEY solo en servidor

# API
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000

# Web
cd apps/web && pnpm install
API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

Abre `http://127.0.0.1:5173/app`.

---

## Docker

| Archivo | Uso |
| --- | --- |
| `compose.yaml` | Producción / Openship (`:8080`) |
| `infra/compose/compose.yaml` | Local (`127.0.0.1:8180`) |

```bash
make up          # local + RustFS
make logs
make down

# prod-shaped build
docker compose -f compose.yaml build
```

Guía completa → [`docs/DOCKER.md`](docs/DOCKER.md)

```mermaid
flowchart LR
  C[Cliente] --> E[Envoy]
  E -->|/api| A[API]
  E --> W[Web]
  A <--> N[NATS]
```

---

## Backend (`apps/api`)

| | |
| --- | --- |
| Stack | Python ≥3.14 · FastAPI · uv · httpx · nats-py |
| Orquestador | `create_app()` + lifespan — **sin** Temporal/Celery |
| Bus | NATS JetStream+Core si `NATS_URL`; si no, in-memory |
| Módulos | `payments` · `rooms` · `settlements` |
| Cobros | Solo `live` hacia pey; simulación HTTP eliminada |

---

## Diagramas

También en `/speech`.

| | Archivo |
| --- | --- |
| Context C4 | [`docs/diagrams/context.svg`](docs/diagrams/context.svg) |
| Internals | [`docs/diagrams/internals.svg`](docs/diagrams/internals.svg) |
| Hexagonal | [`docs/diagrams/hexagonal.svg`](docs/diagrams/hexagonal.svg) |
| CoDi flow | [`docs/diagrams/codi-flow.svg`](docs/diagrams/codi-flow.svg) |
| Settlement | [`docs/diagrams/settlement-flow.svg`](docs/diagrams/settlement-flow.svg) |

![System context](docs/diagrams/context.svg)

![Internal architecture](docs/diagrams/internals.svg)

![Hexagonal map](docs/diagrams/hexagonal.svg)

![CoDi pipeline](docs/diagrams/codi-flow.svg)

![Settlement clearing](docs/diagrams/settlement-flow.svg)

---

## Calidad

```bash
make check
make test
cd apps/web && pnpm run check && pnpm run build
```

CI: `.github/workflows/ci.yml`

---

## Licencia

[MIT](LICENSE)
