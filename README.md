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

## Diagramas de arquitectura

Generados con `python3 scripts/generate_architecture_diagrams.py` (Obsidian Ember). Embebidos también en `/speech` y documentados en `docs/ARCHITECTURE.md`.

| Diagrama | Archivo |
| --- | --- |
| Contexto (C4 L1) | [`docs/diagrams/context.svg`](docs/diagrams/context.svg) |
| Hexagonal / Clean Architecture | [`docs/diagrams/hexagonal.svg`](docs/diagrams/hexagonal.svg) |
| Flujo CoDi live | [`docs/diagrams/codi-flow.svg`](docs/diagrams/codi-flow.svg) |
| Sala de cobro grupal | [`docs/diagrams/room-flow.svg`](docs/diagrams/room-flow.svg) |
| Netting / compensación | [`docs/diagrams/netting-flow.svg`](docs/diagrams/netting-flow.svg) |

![Contexto Salda](docs/diagrams/context.svg)

![Arquitectura hexagonal](docs/diagrams/hexagonal.svg)

![Flujo CoDi](docs/diagrams/codi-flow.svg)

![Flujo de salas](docs/diagrams/room-flow.svg)

![Netting y split](docs/diagrams/netting-flow.svg)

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
