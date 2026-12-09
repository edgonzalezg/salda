# Salda

Divide, compensa y cobra cuentas en México con **CoDi** a través del API de **pey**: salas en vivo, QR, Push al celular y links directos a cuenta. Sin comisión por terminal y sin custodia de fondos.

> Hackatón México 2026 · Repositorio: [edgonzalezg/salda](https://github.com/edgonzalezg/salda)

## Consola producto

La experiencia principal para jueces y demos vive en **`/app`**:

| Módulo | Qué hace |
| --- | --- |
| Cobros | Salas compartibles con progreso en vivo |
| Dividir cuentas | Split grupal y netting de deudas cruzadas |
| Canales | QR CoDi · Push · Link vía pey |
| Resultados | Timeline y confirmaciones |

Landing marketing en `/`. Speech del pitch en `/speech`. Privacidad en `/privacy`.

## Arranque local

```sh
# API (FastAPI hexagonal)
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000

# Web (Astro + React)
cd apps/web
pnpm install
API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

Abre `http://127.0.0.1:5173/app`. Las credenciales pey van solo en el servidor (`.env`).

Docker / Envoy: ver `infra/compose`.

## Documentación

- [Arquitectura y diagramas](docs/ARCHITECTURE.md)
- [Pruebas técnicas](docs/TESTING.md)
- [Paquete de entrega del hackathon](docs/SUBMISSION.md)
- [Speech](docs/SPEECH.md)
- [Pitch deck](docs/pitch/Salda-Hackaton-Pitch.pptx)

## Pruebas

```sh
uv run --project apps/api pytest -q
cd apps/web && npx tsc --noEmit
```

Última corrida API: **12 passed**.

## Stack

- **Web**: Astro 7, React 19, GSAP, Lenis, Three.js, Atomic Design + feature folders.
- **API**: FastAPI, arquitectura hexagonal (payments / rooms / settlements), webhooks firmados.
- **Pagos**: pey → Banxico CoDi / SPEI.

## Licencia

[MIT](LICENSE).
