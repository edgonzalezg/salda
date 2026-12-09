# Arquitectura técnica · Salda

Monorepo: consola web (Astro + React) y API hexagonal (FastAPI) integrada con el API productivo de pey para Mensajes de Cobro CoDi (QR, Push, Link).

Diagramas en `docs/diagrams/` (SVG plano, tipografía IBM Plex, nomenclatura de código). Regenerar: `python3 scripts/generate_architecture_diagrams.py`.

## System context (C4 L1)

![System context](diagrams/context.svg)

Operador y participante hablan con Salda por HTTPS; Salda emite cobros vía `PeyGatewayPort` hacia `api.pey.mx`; Banxico/SPEI liquida banco→banco; Standard Webhooks confirman el cargo.

## Internal architecture

![Internal architecture](diagrams/internals.svg)

Actores y clientes (`/app`, `/pay`) → módulos implementados (`settlements`, `rooms`, `payments`) → runtime compartido (`SecurityMiddleware`, EventBus) y rail pey/Banxico. El dinero no entra a Salda.

## Hexagonal map

![Hexagonal map](diagrams/hexagonal.svg)

`entrypoints/` → `application/` (use cases) → `domain/` · adapters implementan `application/ports/` (`PeyGatewayPort`, `PaymentLedgerPort`, `WebhookVerifierPort`, `RoomRepositoryPort`). Wiring en `modules/*/bootstrap/providers.py`.

## CoDi issue + confirm

![CoDi pipeline](diagrams/codi-flow.svg)

1. `POST /payments/codi/*` · 2. `CodiUseCases` · 3. `PeyGatewayAdapter` · 4. Banxico CoDi/SPEI · 5. `POST /webhooks/pey` (HMAC) · 6. ledger → `PAID` / room `SETTLED`.

## Settlement → clearing

![Settlement clearing](diagrams/settlement-flow.svg)

Grafo de `Obligation` → `optimizer`/`splitter` → `SettlementPlan` residual → `ClearingRoom` + legs → CoDi por residual → webhooks hasta `progress_ratio = 1.0`.

## Capas web

- Atomic Design: atoms → molecules → organisms → pages/layouts.
- Feature folders: `payments`, `rooms`, `settlements`, `showcase`, `webgl`, `motion`.
- Consola producto: `/app`. Speech + diagramas: `/speech`. Sala pública: `/pay/:roomId`.

## Seguridad

- Sin custodia de fondos.
- Webhooks fall-closed si falta secreto.
- PII minimizada (teléfonos enmascarados).
- Credenciales pey solo en proceso de `apps/api`.

## Infra

- Compose + Envoy para gateway local.
- Snapshot opcional de ledger en object storage (S3-compatible).
- Health: web `/health`; readiness en API.
