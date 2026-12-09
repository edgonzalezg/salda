# Arquitectura técnica · Salda

Salda es un monorepo con consola web (Astro + React) y API hexagonal (FastAPI) que integra el API productivo de pey para Mensajes de Cobro CoDi (QR, Push y Link).

Los diagramas están en SVG con branding Obsidian Ember (fondo `#090706`, acento `#f54900`, tipografía Plus Jakarta Sans).

## Vista de contexto

![Contexto Salda](diagrams/context.svg)

De la consola web a pey y Banxico CoDi/SPEI; el webhook firmado regresa a la API y actualiza la UI.

## Hexagonal (API)

![Arquitectura hexagonal](diagrams/hexagonal.svg)

Capas: entrypoints HTTP → application/use cases → domain → adapters (pey, ledger, event bus).

## Flujo de cobro CoDi

![Flujo CoDi](diagrams/codi-flow.svg)

1. Elegir canal · 2. API Salda · 3. pey · 4. Banco · 5. Webhook PAID · 6. UI actualizada.

## Flujo de sala compartida

![Flujo de salas](diagrams/room-flow.svg)

Crear sala → compartir `/pay/ROOM` → emitir CoDi por leg → confirmar → SETTLED al 100%.

## Compensación y división

![Netting y split](diagrams/netting-flow.svg)

Obligaciones o gastos → optimizer/splitter → residuales → cobro CoDi vía pey.

## Capas web

- **Atomic Design**: atoms → molecules → organisms → pages/layouts.
- **Feature folders**: `payments`, `rooms`, `settlements`, `showcase`, `webgl`, `motion`.
- **Consola producto**: `/app` con módulos Cobros, Dividir cuentas, Canales y Resultados.
- **Landing**: marketing Obsidian Ember; CTAs navegan a `/app`.

## Seguridad y cumplimiento

- Sin custodia de fondos: dispersión directa a cuenta destino vía pey/Banxico.
- Webhooks con verificación de firma; fall-closed si falta secreto.
- Minimización PII (teléfonos enmascarados, sin CLABE en claro en UI).
- Headers OWASP en middleware de la API.
- Credenciales pey solo en servidor (variables de entorno).

## Infra

- Compose + Envoy para gateway local.
- Persistencia opcional de snapshots en object storage (RustFS/S3).
- Health: `/health` (web) y endpoints de readiness en API.
