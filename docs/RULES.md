# Cumplimiento · Reglas Hackatón México 2026

> Fuente normativa: [hackatonmexico.com/reglas](https://hackatonmexico.com/reglas)  
> Cierre de entregas: **15 dic 2026, 23:59** Hora Oficial (CDMX)

## Índice

- [Matriz rápida](#matriz-rápida)
- [§6 Proyectos](#6-proyectos)
- [§9 Componentes previos](#9-componentes-previos)
- [§10 Entrega](#10-entrega)
- [§11 Criterios](#11-criterios)
- [Privacidad / Pagadores](#privacidad--pagadores)
- [Qué quedó fuera del código](#qué-quedó-fuera-del-código)

---

## Matriz rápida

| Regla | Exigencia | Cómo lo cumple Salda | Evidencia |
| :---: | --- | --- | --- |
| §6.2 | Integración pey **funcional** (no decorativa ni simulada) | Consola y API emiten CoDi **live** hacia `api.pey.mx` | `CodiUseCases`, `PaymentLinkUseCases`, cliente web `mode: 'live'` |
| §6.3 | Ambiente **productivo** | Defaults y demo apuntan a pey prod | `PeySettings.api_base_url`, Demo Pública |
| §6.8 | Nombre sin sugerir producto oficial pey/CoDi | Nombre **Salda**; copy “usa CoDi / API de pey” | `README`, `/speech` |
| §9 | Declarar previos y terceros | Declaración explícita | [`SUBMISSION.md` §5](./SUBMISSION.md) |
| §10.1 | Descripción ≤ 500 palabras | ~175 palabras listas para Portal | [`SUBMISSION.md` §1](./SUBMISSION.md) |
| §10.2 | Demo Pública sin invitación | `https://salda.edggdev.cloud` | DNS + Openship |
| §10.3 | Video ≤ 3 min, flujo CoDi completo | Guion + checklist | [`SPEECH.md`](./SPEECH.md) |
| §10.4 | Repo / fuente | Público | [edgonzalezg/salda](https://github.com/edgonzalezg/salda) |
| §10.6 | Instrucciones ≤ 1000 palabras | Jurado + local | [`SUBMISSION.md` §6](./SUBMISSION.md) |
| §10.4–5 | Congelar demo; disponibilidad post-cierre | `always_on`; sin deploys sustanciales post-cierre | Openship sleep mode |
| LFPDPPP | Aviso propio; datos de prueba | `/privacy`; escenarios sintéticos | `apps/web/src/pages/privacy` |

```mermaid
flowchart TB
  subgraph entrega["§10 Entrega Portal"]
    D[Descripción]
    P[Demo Pública]
    V[Video ≤3 min]
    R[Repo]
    C[Componentes §9]
    I[Instrucciones]
  end
  P --> App["/app live CoDi"]
  App --> Pey["api.pey.mx"]
  Pey --> WH["Webhook firmado"]
  WH --> UI["Resultados / sala"]
```

---

## §6 Proyectos

### Integración (§6.2)

> *«Una integración decorativa, **simulada** o solo prometida no cumple este requisito.»*

| Capacidad | Estado |
| --- | :---: |
| QR CoDi via pey | ✅ live |
| Push CoDi via pey | ✅ live |
| Payment Link via pey | ✅ live |
| Webhook Standard Webhooks | ✅ firmado / fail-closed |
| Endpoint `/api/webhooks/pey/simulate` | ❌ eliminado |
| `mode=simulation` en emisión | ❌ `403 simulation_forbidden` |
| Adapter simulador en wiring prod | ❌ solo test double en unit tests |

### Ambiente productivo (§6.3)

| Pieza | Valor |
| --- | --- |
| API pey | `https://api.pey.mx` |
| Demo | `https://salda.edggdev.cloud` |
| Redirects | `PEY_SUCCESS_URL` / `PEY_BACK_URL` → subdominio demo |

### Nombre (§6.8)

Correcto: *«Salda usa CoDi»*, *«integrado con el API de pey»*.  
Incorrecto: nombres tipo *CoDi Pagos* / *pey Wallet*.

---

## §9 Componentes previos

<details>
<summary><strong>Trabajo del Periodo de Construcción</strong></summary>

- Integración productiva pey/CoDi + webhooks
- Módulos hexagonal `payments` · `rooms` · `settlements`
- Consola `/app`, salas `/pay/{id}`, event bus
- UI Obsidian Ember, `/speech`, diagramas

</details>

<details>
<summary><strong>Previos propios</strong></summary>

- Motion / ink-field de proyectos personales (base técnica)
- Convenciones de monorepo del autor

</details>

<details>
<summary><strong>Terceros</strong></summary>

Astro · React · Three/OGL · GSAP · Lenis · FastAPI · uv · NATS · Envoy · Docker · API pey · marcas Banxico/CoDi/SPEI (atribución)

</details>

---

## §10 Entrega

| # | Elemento | Ubicación canónica |
| ---: | --- | --- |
| 1 | Nombre + descripción | [`SUBMISSION.md`](./SUBMISSION.md) §1 |
| 2 | Demo Pública | `https://salda.edggdev.cloud` |
| 3 | Video | [`SPEECH.md`](./SPEECH.md) + URL en Portal |
| 4 | Repo | `https://github.com/edgonzalezg/salda` |
| 5 | Declaración §9 | [`SUBMISSION.md`](./SUBMISSION.md) §5 |
| 6 | Instrucciones | [`SUBMISSION.md`](./SUBMISSION.md) §6 · [`TESTING.md`](./TESTING.md) |

### Checklist pre-cierre

- [ ] Demo responde en `/`, `/app`, `/speech`, `/privacy`, `/health`
- [ ] Cobro CoDi live visible en video
- [ ] Webhook o estatus live reaccionan en UI
- [ ] Descripción pegada en Portal (≤ 500 palabras)
- [ ] Instrucciones pegadas (≤ 1000 palabras)
- [ ] Declaración de componentes marcada
- [ ] URL de video pública
- [ ] Tras cierre: sin cambios sustanciales en la URL de demo

---

## §11 Criterios

| Criterio | Peso | Cobertura Salda |
| --- | ---: | --- |
| Uso CoDi / pey | 30% | QR · Push · Link live + webhooks |
| Impacto | 25% | Netting + menos transferencias |
| Ejecución técnica | 15% | Hexagonal · tests · WS · fail-closed |
| Experiencia | 15% | `/app` · Obsidian Ember · `/speech` |
| Originalidad | 15% | Netting + salas + CoDi unidos |

---

## Privacidad / Pagadores

| Exigencia | Implementación |
| --- | --- |
| Aviso propio | `/privacy` |
| Minimización | Teléfono enmascarado; sin CLABE en claro |
| Datos de prueba | Escenarios sintéticos en consola |
| ARCO | Contacto en aviso: `edglz.dev@gmail.com` |
| pey como encargado | Referenciado en aviso (§ términos API) |

---

## Qué quedó fuera del código

| Tema | Notas |
| --- | --- |
| Grabación del video | Manual; guion listo |
| Habilitación CoDi en portal pey | Cuenta Integradora del representante |
| `PEY_WEBHOOK_SECRET` en prod | Configurar en Openship cuando pey lo emita |
| Dominio apex propio | No requerido; subdominio válido (§10.2) |

---

Ver también: [DOCKER.md](./DOCKER.md) · [SUBMISSION.md](./SUBMISSION.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)
