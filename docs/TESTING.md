# Pruebas técnicas · Salda

## Resumen

| Suite | Ubicación | Resultado observado |
| --- | --- | --- |
| API unitaria | `apps/api/tests` | **12 passed** (`uv run pytest -q`) |
| Tipado web | `apps/web` | `npx tsc --noEmit` |
| Build web | `apps/web` | `pnpm build` / `npm run build` |
| Lint API | `apps/api` | `uv run ruff check src` |

## Cómo ejecutar

Desde la raíz del monorepo:

```sh
# API
uv run --project apps/api pytest -q

# Tipado frontend
cd apps/web && npx tsc --noEmit

# Build frontend
cd apps/web && pnpm build
```

## Cobertura de la suite API

- **Settlements**: ciclo cerrado reduce volumen; split grupal balancea a cero.
- **Payments / CoDi**: enmascarado PII, protección replay de webhooks, fail-closed sin secreto, firmas inválidas.
- **Rooms**: ciclo de vida vía event bus, sanitización PII, límites de memoria, WebSocket de snapshots.
- **Shared**: headers de seguridad OWASP, rechazo de payloads oversized, codec de eventos y routing tipado.

## Pruebas manuales para el jurado

1. Abrir la Demo Pública (landing) y entrar a **Consola** (`/app`).
2. Módulo **Cobros**: abrir escenario de cena, emitir QR CoDi en un leg.
3. Módulo **Dividir cuentas**: calcular split y abrir sala desde residuales.
4. Módulo **Canales**: generar QR, Push (10 dígitos) o Link.
5. Módulo **Resultados**: confirmar cobro en simulación o esperar webhook live.
6. Abrir enlace público `/pay/{roomId}` y ver progreso en vivo.

## Nota de ambientes

- Si CoDi no está habilitado en el portal pey del proyecto, la consola usa simulación operable para el pitch.
- En productivo con webhook secret configurado, la confirmación llega por webhook firmado.
