# Entrega Hackatón México · Salda

Paquete alineado a la sección 10 de [Reglas del Hackatón México](https://hackatonmexico.com/reglas).

## 1. Nombre y descripción (≤ 500 palabras)

**Salda** divide, compensa y cobra cuentas en México con CoDi a través del API de pey, sin comisión por terminal y sin custodia de fondos.

Problema: amigos, roomies y PyMEs se persiguen con capturas de WhatsApp o pagan 3.5% en TPV. Las deudas cruzadas multiplican transferencias innecesarias.

Qué hace: (1) salas compartibles con progreso en vivo; (2) compensación automática de obligaciones cruzadas y división de gastos grupales; (3) cobro residual o directo por QR CoDi, Push al celular o Link HTTPS vía pey; (4) confirmación por webhook firmado y actualización de la UI.

Cómo usa el API de pey: la API hexagonal de Salda crea Mensajes de Cobro CoDi (QR, Push, Link), consulta estatus y verifica webhooks Standard Webhooks. El dinero viaja directo a la cuenta destino en el ecosistema Banxico/SPEI; Salda no concentra fondos.

## 2. Demo Pública

- Landing: raíz del despliegue.
- Consola producto: `/app` (Cobros · Dividir cuentas · Canales · Resultados).
- Sala pública: `/pay/{roomId}`.
- Repositorio: https://github.com/edgonzalezg/salda

## 3. Video (≤ 3 min)

Grabar el flujo completo: generar Mensaje de Cobro CoDi desde `/app` → mostrar QR/Push/Link → confirmar resultado (webhook o simulación documentada) → ver sala/rail actualizado.

Guion sugerido: ver `docs/SPEECH.md` y la página `/speech` en la UI.

## 4. Repositorio

https://github.com/edgonzalezg/salda (público, cuenta personal `edgonzalezg`).

## 5. Declaración de componentes previos y terceros

- Trabajo sustancial del Periodo de Construcción: integración pey/CoDi, salas, settlements, consola `/app`, UI Obsidian Ember.
- Terceros: Astro, React, Three.js, GSAP, Lenis, FastAPI, pey API, Banxico CoDi/SPEI (marcas con atribución visual).
- Referencias de motion/ink-field adaptadas de proyectos personales previos (declarados como base técnica, no producto).
- IA asistió en implementación; el Equipo responde por el resultado.

## 6. Instrucciones para probar (≤ 1000 palabras)

Ver `docs/TESTING.md` y sección «Arranque» del `README.md`.

Resumen rápido:

```sh
# API
uv run --project apps/api uvicorn salda.main:app --reload --port 8000

# Web (con API_ORIGIN apuntando al gateway/API)
cd apps/web && pnpm dev -- --port 5173
```

Abrir `http://127.0.0.1:5173/app`. Credenciales pey en `.env` del servidor (nunca en el cliente).

## 7. Integrantes

- Representante: Eduardo González (`edgonzalezg`) — alinear con Portal pey.build.

## Criterios del jurado (sección 11)

| Criterio | Cómo lo cubre Salda |
| --- | --- |
| Uso CoDi / pey (30%) | QR, Push, Link reales vía API; webhooks; 0% comisión |
| Impacto (25%) | Amigos, roomies y PyMEs con menos transferencias |
| Ejecución técnica (15%) | Hexagonal, tests API, WS de salas, fail-closed webhooks |
| Experiencia (15%) | Consola `/app`, Obsidian Ember, speech/pitch |
| Originalidad (15%) | Netting + salas + CoDi en un solo producto |

## Materiales opcionales

- Pitch deck: `docs/pitch/Salda-Hackaton-Pitch.pptx`
- Arquitectura: `docs/ARCHITECTURE.md`
- Speech UI: `/speech`
