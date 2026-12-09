# Pruebas · Salda

> Demo Pública y video = cobros CoDi **live** (pey productivo).  
> Suite automática ≠ sustituto de la demo del jurado.  
> Docker: [`DOCKER.md`](./DOCKER.md) · Reglas: [`RULES.md`](./RULES.md)

## Para el jurado (manual)

1. Abrir https://salda.edggdev.cloud → **Consola** (`/app`).
2. **Cobros:** escenario → emitir QR CoDi en un leg.
3. **Canales:** QR, Push (10 dígitos) o Link — `mode=live` hacia `api.pey.mx`.
4. **Resultados:** timeline / confirmación (webhook firmado o estatus live).
5. **Dividir cuentas:** split o netting → sala desde residuales.
6. Abrir `/pay/{roomId}` y ver progreso en vivo.

Si falta habilitación CoDi o `PEY_API_KEY` en el servidor, la UI muestra el error de pey. No hay camino de “simulación operable” en la consola web.

## Suite automática (desarrolladores)

| Suite | Ubicación | Cómo |
| --- | --- | --- |
| API unitaria | `apps/api/tests` | `uv run --project apps/api pytest -q` |
| Tipado / check web | `apps/web` | `cd apps/web && pnpm run check` |
| Build web | `apps/web` | `cd apps/web && pnpm build` |
| Lint API | `apps/api` | `uv run --project apps/api ruff check src` |
| Make | raíz | `make check` · `make test` |

### Cobertura API

- **Settlements:** ciclo cerrado reduce volumen; split grupal balancea a cero.
- **Payments / CoDi:** enmascarado PII, replay de webhooks, fail-closed sin secreto, firmas inválidas; simulación local **solo** en tests / endpoint de sandbox, nunca sobre cargos `live`.
- **Rooms:** ciclo de vida vía event bus, límites, WebSocket de snapshots.
- **Shared:** headers de seguridad, payloads oversized, codec de eventos.

## Ambientes

| Ambiente | Uso |
| --- | --- |
| Productivo (`api.pey.mx`) | Demo Pública, video, evaluación |
| Local + `PEY_API_KEY` | Desarrollo contra pey |
| Tests unitarios | Adaptador simulador aislado; no es la demo del jurado |
