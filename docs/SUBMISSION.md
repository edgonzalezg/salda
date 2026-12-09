# Entrega Hackatón México · Salda

> Paquete listo para el Portal · [Reglas §10](https://hackatonmexico.com/reglas) · Cumplimiento detallado: [`RULES.md`](./RULES.md)  
> Cierre: **15 dic 2026, 23:59** Hora Oficial (CDMX)

```mermaid
flowchart LR
  Portal[Portal pey.build] --> S[SUBMISSION]
  S --> Demo[salda.edggdev.cloud]
  S --> Video[Video ≤3 min]
  S --> Repo[GitHub salda]
```

## Checklist Portal

| # | Elemento obligatorio | Dónde |
| --- | --- | --- |
| 1 | Nombre + descripción (≤ 500 palabras) | §1 abajo |
| 2 | Demo Pública (enlace sin invitación) | §2 · `https://salda.edggdev.cloud` |
| 3 | Video ≤ 3 min (flujo CoDi completo) | §3 · pendiente de URL final |
| 4 | Repositorio / fuente | §4 · `https://github.com/edgonzalezg/salda` |
| 5 | Declaración componentes previos / terceros | §5 |
| 6 | Instrucciones para probar (≤ 1000 palabras) | §6 |

Opcional: pitch deck, arquitectura, métricas.

**Ambiente:** productivo (`api.pey.mx`). La consola web solo emite cobros `mode=live`. Sin login en la demo.

**Congelamiento:** desde el cierre hasta el anuncio de resultados no se despliegan cambios sustanciales en la Demo Pública. Disponibilidad mínima hasta el anuncio; recomendado hasta **31 ene 2027**.

---

## 1. Nombre y descripción (≤ 500 palabras)

**Nombre:** Salda

**Descripción (copiar al Portal):**

Salda divide, compensa y cobra cuentas en México con CoDi a través del API de pey, sin comisión por terminal y sin custodia de fondos.

Problema: amigos, roomies y PyMEs se persiguen con capturas de WhatsApp o pagan comisiones de TPV. Las deudas cruzadas multiplican transferencias innecesarias y nadie ve quién ya liquidó.

Qué hace: (1) salas compartibles con progreso en vivo; (2) compensación automática de obligaciones cruzadas y división de gastos grupales; (3) cobro residual o directo por QR CoDi, Push al celular o Link HTTPS; (4) confirmación por webhook firmado y actualización de la UI y de la sala pública.

Cómo usa el API de pey: la API hexagonal de Salda crea Mensajes de Cobro CoDi (QR, Push, Link) en ambiente productivo, consulta estatus y verifica webhooks Standard Webhooks. El dinero viaja directo a la cuenta destino en el ecosistema Banxico/SPEI; Salda no concentra fondos ni opera como wallet.

Para el jurado: abrir la Demo Pública, entrar a `/app`, emitir un cobro CoDi live y observar el resultado en Canales/Resultados o en `/pay/{roomId}`.

---

## 2. Demo Pública

**URL primaria:** https://salda.edggdev.cloud

| Ruta | Qué ver |
| --- | --- |
| `/` | Landing |
| `/app` | Consola (Cobros · Dividir · Canales · Resultados) |
| `/pay/{roomId}` | Sala pública con progreso en vivo |
| `/speech` | Guion del pitch + diagramas |
| `/privacy` | Aviso de privacidad (LFPDPPP) |
| `/health` | Healthcheck |

Sin invitación ni credenciales de prueba: la demo es abierta.

Webhook pey (cuando se configure en el portal): `https://salda.edggdev.cloud/api/webhooks/pey`

---

## 3. Video (≤ 3 min)

**Requisito:** mostrar el flujo completo de un cobro CoDi generado por Salda, desde el Mensaje de Cobro hasta que el Proyecto reacciona al resultado. No se exige calidad profesional.

**Guion:** `docs/SPEECH.md` · UI de apoyo: `/speech`

**URL del video:** _(pegar aquí el enlace público al cerrar la grabación)_

Checklist de toma:

1. Landing → Consola `/app`
2. Cobros o Canales → emitir QR / Push / Link live vía pey
3. Mostrar rail / estado del cargo
4. Confirmación (webhook firmado o estatus live)
5. Sala o Resultados actualizados

---

## 4. Repositorio

https://github.com/edgonzalezg/salda  

Público · cuenta personal `edgonzalezg` · rama `main`.

---

## 5. Declaración de componentes previos y terceros (sección 9)

**Trabajo del Periodo de Construcción (sustancial y evaluable):**

- Integración productiva pey/CoDi (QR, Push, Link) y webhooks firmados
- Módulos hexagonal `payments`, `rooms`, `settlements`
- Consola `/app`, salas públicas, event bus (NATS o in-memory)
- UI Obsidian Ember, speech `/speech`, diagrama de arquitectura

**Componentes previos propios (base técnica, no el producto):**

- Referencias de motion / ink-field adaptadas de proyectos personales previos
- Tooling y convenciones de monorepo del autor

**Terceros:**

- Astro, React, Three.js / OGL, GSAP, Lenis, driver.js
- FastAPI, uvicorn, uv, httpx, pydantic-settings, nats-py, boto3
- Envoy, NATS, Docker Compose
- API pey · marcas CoDi / Banxico / SPEI (atribución visual; no somos producto oficial)

**IA:** asistió en implementación; el Equipo responde por el resultado entregado.

---

## 6. Instrucciones para probar (≤ 1000 palabras)

### A. Jurado — Demo Pública (recomendado)

1. Abrir https://salda.edggdev.cloud
2. Ir a **Consola** (`/app`)
3. **Cobros:** abrir un escenario, emitir QR CoDi en un leg
4. **Canales:** generar QR, Push (10 dígitos) o Link — respuestas live de `api.pey.mx`
5. **Resultados:** timeline de confirmaciones / webhooks
6. **Dividir cuentas:** split o netting → abrir sala desde residuales
7. Abrir `/pay/{roomId}` en otra pestaña y ver progreso
8. Opcional: `/speech` para el pitch y diagramas; `/privacy` para el aviso

Si pey o CoDi no están habilitados en la cuenta Integradora, la UI muestra el error real (no hay mock de cobro en la consola).

### B. Arranque local (revisión de código)

```sh
cp .env.example .env   # PEY_API_KEY y secretos solo en servidor

# API
uv run --project apps/api uvicorn salda.main:app --reload --host 127.0.0.1 --port 8000

# Web
cd apps/web && pnpm install
API_ORIGIN=http://127.0.0.1:8000 pnpm dev -- --host 127.0.0.1 --port 5173
```

Abrir `http://127.0.0.1:5173/app`. Compose completo (gateway + NATS + api + web): `infra/compose/compose.yaml`.

Pruebas automatizadas: ver `docs/TESTING.md` (`make test` / `uv run --project apps/api pytest -q`).

---

## 7. Integrantes

- **Representante:** Eduardo González — GitHub `edgonzalezg` — alinear perfil con Portal [pey.build](https://pey.build)

---

## Criterios del jurado (sección 11)

| Criterio | Cómo lo cubre Salda |
| --- | --- |
| Uso CoDi / pey (30%) | QR, Push, Link live; webhooks; 0% comisión terminal |
| Impacto (25%) | Menos transferencias para amigos, roomies y PyMEs |
| Ejecución técnica (15%) | Hexagonal, tests API, WS de salas, fail-closed webhooks |
| Experiencia (15%) | Consola `/app`, Obsidian Ember, `/speech` |
| Originalidad (15%) | Netting + salas + CoDi en un solo producto |

## Materiales opcionales

- Pitch: `docs/pitch/` (si existe el PPTX)
- Arquitectura: `docs/ARCHITECTURE.md` · SVGs en `docs/diagrams/`
- Speech UI: `/speech`
