# Docker · Salda

> Stack contenedorizado para demo pública y desarrollo local.
> Compose de producción en la raíz; compose local bajo `infra/compose/`.

## Índice

1. [Mapa de artefactos](#mapa-de-artefactos)
2. [Arquitectura del stack](#arquitectura-del-stack)
3. [Variables de entorno](#variables-de-entorno)
4. [Arranque local](#arranque-local)
5. [Producción / Openship](#producción--openship)
6. [Healthchecks](#healthchecks)
7. [Routing Envoy](#routing-envoy)
8. [Build contexts](#build-contexts)
9. [Troubleshooting](#troubleshooting)
10. [Comandos Make](#comandos-make)

---

## Mapa de artefactos

| Ruta | Rol |
| --- | --- |
| [`compose.yaml`](../compose.yaml) | **Producción** (Openship). Contexts `./apps/*`, puerto gateway `8080`. |
| [`infra/compose/compose.yaml`](../infra/compose/compose.yaml) | **Local**. Gateway en `127.0.0.1:8180` por defecto. |
| [`infra/compose/compose.rustfs.yaml`](../infra/compose/compose.rustfs.yaml) | Overlay S3-compatible (RustFS) para snapshots. |
| [`infra/compose/compose.aws.yaml`](../infra/compose/compose.aws.yaml) | Overlay credenciales AWS reales. |
| [`apps/api/Dockerfile`](../apps/api/Dockerfile) | Imagen API (uv + Python 3.14 + uvicorn). |
| [`apps/web/Dockerfile`](../apps/web/Dockerfile) | Imagen Web (pnpm build → Node standalone). |
| [`infra/envoy/envoy.yaml`](../infra/envoy/envoy.yaml) | Config Envoy (`/api/*` → api, resto → web, WS). |
| [`infra/envoy/Dockerfile`](../infra/envoy/Dockerfile) | Imagen gateway (config embebida; sin bind mounts en prod). |
| [`infra/docker/`](../infra/docker/) | Copias de referencia de los Dockerfiles. |

```text
hackaton-project/
├── compose.yaml                 ← prod / Openship
├── apps/
│   ├── api/Dockerfile
│   └── web/Dockerfile
└── infra/
    ├── compose/
    │   ├── compose.yaml         ← local
    │   ├── compose.rustfs.yaml
    │   └── compose.aws.yaml
    ├── docker/{api,web}/
    └── envoy/envoy.yaml
```

---

## Arquitectura del stack

```mermaid
flowchart LR
  Client([Cliente HTTPS]) --> GW[gateway<br/>Envoy :8080]
  GW -->|/api/* · WS| API[api<br/>FastAPI :8000]
  GW -->|/*| WEB[web<br/>Astro :3000]
  API <-->|JetStream · Core| NATS[nats<br/>:4222]
  WEB -.->|API_ORIGIN server-side| API
```

| Servicio | Imagen / build | Red | Expone |
| --- | --- | --- | --- |
| `gateway` | build `infra/envoy` (prod) · imagen + bind (local) | `edge` | `8080` (prod) / `8180` (local) |
| `api` | build `apps/api` | `edge` + `internal` | interno `8000` |
| `web` | build `apps/web` | `edge` | interno `3000` |
| `nats` | `nats:2.12-alpine` (`-js`) | `internal` | interno `4222` |

<details>
<summary><strong>Hardening compartido</strong> (<code>x-hardening</code>)</summary>

- `read_only: true` + `tmpfs: [/tmp]`
- `cap_drop: [ALL]`
- `security_opt: [no-new-privileges:true]`
- `pids_limit: 128`
- límites de memoria por servicio (`128`–`512` MB)

</details>

---

## Variables de entorno

Plantilla: [`.env.example`](../.env.example). Secretos **solo** en servidor / Openship env — nunca en el cliente web.

| Variable | Obligatoria | Descripción |
| --- | ---: | --- |
| `PEY_API_KEY` | sí (demo live) | Clave productiva pey |
| `PEY_API_BASE_URL` | | Default `https://api.pey.mx` |
| `PEY_WEBHOOK_SECRET` | recomendada | Standard Webhooks; sin ella los webhooks live fallan cerrados |
| `PEY_SUCCESS_URL` | | Default demo: `https://salda.edggdev.cloud/payment-success` |
| `PEY_BACK_URL` | | Default demo: `https://salda.edggdev.cloud/` |
| `NATS_URL` | | En compose: `nats://nats:4222`; vacío → bus in-memory |
| `GATEWAY_BIND` / `GATEWAY_PORT` | local | Solo compose local (`127.0.0.1` / `8180`) |
| `S3_*` / RustFS | opcional | Snapshots de ledger |

> **Demo Pública:** `https://salda.edggdev.cloud`  
> Webhook pey: `https://salda.edggdev.cloud/api/webhooks/pey`

---

## Arranque local

### Opción A — Make (gateway + RustFS)

```bash
cp .env.example .env   # completar PEY_*
make up                # infra/compose + rustfs
make logs              # gateway + api
# UI: http://127.0.0.1:8180/app
make down
```

### Opción B — Compose local mínimo

```bash
docker compose --env-file .env -f infra/compose/compose.yaml up -d --build --wait
curl -sf http://127.0.0.1:8180/health
open http://127.0.0.1:8180/app
```

### Opción C — Dev sin Docker (API + web)

```bash
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000
cd apps/web && API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

---

## Producción / Openship

| Campo | Valor |
| --- | --- |
| Compose | `compose.yaml` (raíz) |
| Puerto público | `8080` (servicio `gateway`) |
| Hostname | `salda.edggdev.cloud` |
| DNS | `A` → IP del servidor Openship (DNS-only para ACME) |
| Sleep | `always_on` |

```bash
# Build local de verificación (mismos contexts que prod)
docker compose -f compose.yaml build
docker compose -f compose.yaml config >/dev/null
```

> Openship **rechaza** contexts con `../`. Por eso prod usa `./apps/api` y `./apps/web` desde la raíz.

---

## Healthchecks

| Target | Probe |
| --- | --- |
| Gateway | `GET /health`, `GET /ready` |
| API | `GET http://127.0.0.1:8000/health` |
| Web | `GET http://127.0.0.1:3000/health` |
| NATS | `GET http://127.0.0.1:8222/healthz` |

`depends_on` usa `condition: service_healthy` para `nats → api` y `api+web → gateway`.

---

## Routing Envoy

| Match | Upstream |
| --- | --- |
| `/health`, `/ready` | directo gateway |
| `/api/rooms/SAL-*/ws` | API (WebSocket) |
| `/api/webhooks/`, `/api/` | API |
| `/openapi.json`, `/docs` | API |
| `/*` | Web |

---

## Build contexts

| Servicio | Context | Dockerfile |
| --- | --- | --- |
| `api` | `./apps/api` (prod) · `../../apps/api` (local) | `Dockerfile` **dentro** del context |
| `web` | `./apps/web` (prod) · `../../apps/web` (local) | `Dockerfile` **dentro** del context |

<details>
<summary><strong>API multi-stage</strong></summary>

1. `uv sync --frozen` + compile bytecode  
2. Runtime slim, user `app`, `uvicorn salda.main:create_app --factory`

</details>

<details>
<summary><strong>Web multi-stage</strong></summary>

1. `pnpm install --frozen-lockfile` → `pnpm run build` → `pnpm prune --prod`  
2. Runtime: `node dist/server/entry.mjs`, `HOST=0.0.0.0`, `PORT=3000`

</details>

---

## Troubleshooting

| Síntoma | Causa probable | Acción |
| --- | --- | --- |
| `path escapes the linked repository` | Context con `../` en Openship | Usar `compose.yaml` de la raíz |
| `Host bind mounts are disabled` | Volume de host en Openship | Gateway con config embebida (`infra/envoy/Dockerfile`) |
| `dockerfile must be a path inside its build context` | Dockerfile fuera del context | `apps/*/Dockerfile` |
| Gateway unhealthy | api/web aún no ready | `docker compose logs api web` |
| Cobros fallan | Sin `PEY_API_KEY` / CoDi | Configurar portal pey + env |
| Webhooks 503 | Sin `PEY_WEBHOOK_SECRET` | Fail-closed esperado |
| WS rooms cae | Proxy sin upgrade | Envoy ya declara `upgrade_configs: websocket` |

---

## Comandos Make

| Target | Acción |
| --- | --- |
| `make up` | Local compose + RustFS |
| `make down` | Parar |
| `make logs` | Tail gateway + api |
| `make check` | Lint + tests |
| `make test` | pytest API |

Ver también: [RULES.md](./RULES.md) · [SUBMISSION.md](./SUBMISSION.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)
