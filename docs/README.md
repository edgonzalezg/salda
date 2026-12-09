# Documentación · Salda

```text
docs/
├── README.md          ← estás aquí
├── SUBMISSION.md      ← paquete Portal (§10)
├── RULES.md           ← matriz vs reglas oficiales
├── DOCKER.md          ← Compose · imágenes · deploy
├── ARCHITECTURE.md    ← hexagonal · NATS · Envoy
├── TESTING.md         ← jurado + suite
├── SPEECH.md          ← guion ≤ 3 min
└── diagrams/          ← SVG de arquitectura
```

## Por audiencia

| Si eres… | Empieza por |
| --- | --- |
| **Jurado / Portal** | [SUBMISSION.md](./SUBMISSION.md) → Demo `https://salda.edggdev.cloud` |
| **Revisor de reglas** | [RULES.md](./RULES.md) |
| **Ops / deploy** | [DOCKER.md](./DOCKER.md) |
| **Ingeniería** | [ARCHITECTURE.md](./ARCHITECTURE.md) · [TESTING.md](./TESTING.md) |
| **Pitch / video** | [SPEECH.md](./SPEECH.md) · UI `/speech` |

## Enlaces vivos

| Recurso | URL |
| --- | --- |
| Demo Pública | https://salda.edggdev.cloud |
| Consola | https://salda.edggdev.cloud/app |
| Speech | https://salda.edggdev.cloud/speech |
| Privacidad | https://salda.edggdev.cloud/privacy |
| Repo | https://github.com/edgonzalezg/salda |
| Reglas oficiales | https://hackatonmexico.com/reglas |

## Flujo CoDi (resumen)

```mermaid
sequenceDiagram
  actor U as Operador
  participant W as Web /app
  participant A as API Salda
  participant P as api.pey.mx
  participant B as Banxico / SPEI
  U->>W: Emitir QR / Push / Link
  W->>A: POST /api/payments/codi/* (live)
  A->>P: Mensaje de Cobro CoDi
  P->>B: Liquidación
  P-->>A: Webhook firmado
  A-->>W: Resultados / sala WS
```
