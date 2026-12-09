#!/usr/bin/env python3
"""Generate enterprise Obsidian Ember SVGs that explain how Salda is built."""

from __future__ import annotations

from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "docs" / "diagrams"

BG = "#090706"
PANEL = "#140f0c"
PANEL_2 = "#1a1410"
BORDER = "#3a2c22"
INK = "#f4eee8"
MUTED = "#a89888"
ORANGE = "#f54900"
SOFT = "#ff7a3d"
LINE = "#6e6258"
PAID = "#3dcf8e"


def svg(width: int, height: int, body: str, title: str) -> str:
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">
  <title id="title">{title}</title>
  <desc id="desc">Salda architecture diagram — {title}</desc>
  <defs>
    <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6 Z" fill="{ORANGE}"/>
    </marker>
    <linearGradient id="ember" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{ORANGE}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="{BG}" stop-opacity="0"/>
    </linearGradient>
    <style>
      .t {{ font-family: 'Plus Jakarta Sans', 'IBM Plex Sans', system-ui, sans-serif; }}
      .mono {{ font-family: 'IBM Plex Mono', ui-monospace, monospace; }}
    </style>
  </defs>
  <rect width="{width}" height="{height}" fill="{BG}"/>
  <rect width="{width}" height="{height}" fill="url(#ember)"/>
  {body}
</svg>
'''


def box(x: int, y: int, w: int, h: int, title: str, lines: list[str], accent: bool = False) -> str:
    stroke = ORANGE if accent else BORDER
    fill = PANEL_2 if accent else PANEL
    rows = "\n".join(
        f'<text x="{x + 14}" y="{y + 48 + i * 16}" class="t" font-size="11" fill="{MUTED}">{line}</text>'
        for i, line in enumerate(lines)
    )
    return f'''
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{fill}" stroke="{stroke}" stroke-width="1.2"/>
  <text x="{x + 14}" y="{y + 24}" class="t" font-size="13" font-weight="700" fill="{INK}">{title}</text>
  {rows}
'''


def label(x: int, y: int, text: str, size: int = 12, color: str = INK, weight: str = "700") -> str:
    return f'<text x="{x}" y="{y}" class="t" font-size="{size}" font-weight="{weight}" fill="{color}">{text}</text>'


def arrow(x1: int, y1: int, x2: int, y2: int, text: str = "") -> str:
    mid_x = (x1 + x2) / 2
    mid_y = (y1 + y2) / 2 - 8
    tip = f'<text x="{mid_x}" y="{mid_y}" class="mono" font-size="10" fill="{SOFT}" text-anchor="middle">{text}</text>' if text else ""
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{ORANGE}" stroke-width="1.6" marker-end="url(#arrow)"/>{tip}'


def write_netting() -> None:
    body = f'''
  {label(40, 42, "Salda · Netting / compensación de saldos", 20)}
  {label(40, 64, "Reduce transferencias cruzadas al residual mínimo antes de emitir CoDi", 13, MUTED, "500")}
  {box(40, 100, 200, 120, "1. Obligaciones crudas", ["Sofía → Mateo $600", "Diego → Sofía $400", "Mateo → Diego $250", "Entrada: matriz N×N"], True)}
  {box(280, 100, 220, 120, "2. Motor de netting", ["Agrega posiciones netas", "Elimina ciclos y pares", "Minimiza liquidez móvil", "apps/api · settlements"])}
  {box(540, 100, 220, 120, "3. Residual CoDi", ["Solo saldos que importan", "Menos SPEI / Push / QR", "Ahorro de flujo medible", "Listo para sala de cobro"], True)}
  {arrow(240, 160, 280, 160, "optimize")}
  {arrow(500, 160, 540, 160, "residual")}
  {box(40, 260, 720, 150, "Por qué importa en México", [
    "Sin Salda: cada deuda dispara un SPEI o una captura de WhatsApp.",
    "Con Salda: el dominio SettlementPlan colapsa la red a pagos residuales.",
    "La consola (/app → Dividir) llama al use case de compensación hexagonal.",
    "El residual abre una ClearingRoom live; CoDi confirma por webhook pey firmado."
  ])}
'''
    (OUT / "netting-flow.svg").write_text(svg(800, 440, body, "Netting flow"), encoding="utf-8")


def write_room() -> None:
    body = f'''
  {label(40, 42, "Salda · Sala de cobro grupal", 20)}
  {label(40, 64, "ClearingRoom: un enlace compartible, N legs, confirmación CoDi en vivo", 13, MUTED, "500")}
  {box(40, 100, 170, 110, "A. Escenario", ["Cena / viaje / roomies", "Preset o split custom", "Consola · Cobros"], True)}
  {box(240, 100, 170, 110, "B. Create room", ["POST rooms API", "legs deudor→acreedor", "mode=live siempre"])}
  {box(440, 100, 170, 110, "C. Emitir CoDi", ["QR · Push · Link", "issueLegCharge", "pey Banxico"])}
  {box(640, 100, 140, 110, "D. Webhook", ["Firma HMAC", "leg → PAID", "sala → SETTLED"], True)}
  {arrow(210, 155, 240, 155)}
  {arrow(410, 155, 440, 155)}
  {arrow(610, 155, 640, 155)}
  {box(40, 250, 360, 140, "Participante (vista pública /pay/:id)", [
    "Abre el deep link de la sala",
    "Ve su leg y canal de cobro",
    "Paga en su banca CoDi",
    "Progreso de sala en tiempo real"
  ])}
  {box(430, 250, 350, 140, "Operador (consola dual panel)", [
    "Panel izquierdo: legs y emisión",
    "Panel derecho: QR / resultado",
    "Tour y métrica de avance %",
    "Sin simulación local: solo live pey"
  ], True)}
'''
    (OUT / "room-flow.svg").write_text(svg(820, 430, body, "Room flow"), encoding="utf-8")


def write_codi() -> None:
    body = f'''
  {label(40, 42, "Salda · Flujo CoDi live vía pey", 20)}
  {label(40, 64, "Cero custodia: el dinero nunca entra a Salda; viaja banco → banco", 13, MUTED, "500")}
  {box(40, 110, 150, 100, "Consola Salda", ["Canal elegido", "Monto + concepto", "Referencia"], True)}
  {box(220, 110, 150, 100, "API hexagonal", ["Payment port", "Pey adapter", "Validación"])}
  {box(400, 110, 150, 100, "pey · Banxico", ["QR string", "Push 10 dígitos", "Hosted link"], True)}
  {box(580, 110, 180, 100, "Banca del pagador", ["App CoDi", "SPEI instantáneo", "Acreditación"])}
  {arrow(190, 160, 220, 160)}
  {arrow(370, 160, 400, 160)}
  {arrow(550, 160, 580, 160)}
  {box(220, 250, 360, 120, "Confirmación", [
    "Webhook firmado pey → Salda",
    "Charge status = PAID",
    "Si es leg de sala: progress_ratio sube",
    f"Estado visual: {PAID} (paid) en Resultado"
  ], True)}
  {arrow(670, 210, 400, 250, "callback")}
  {label(40, 400, "Canales: codi_qr · codi_push · payment_link  ·  Sin modo demo  ·  Errores de API se muestran", 12, MUTED, "500")}
'''
    (OUT / "codi-flow.svg").write_text(svg(800, 430, body, "CoDi flow"), encoding="utf-8")


def write_hexagonal() -> None:
    body = f'''
  {label(40, 42, "Salda · Arquitectura hexagonal (Clean Architecture)", 20)}
  {label(40, 64, "apps/api: dominio puro · puertos · adaptadores pey/HTTP · use cases", 13, MUTED, "500")}
  {box(280, 120, 240, 100, "Domain", ["SettlementPlan", "ClearingRoom / RoomLeg", "PaymentCharge", "Invariantes de negocio"], True)}
  {box(280, 250, 240, 90, "Application", ["OptimizeSettlement", "CreateRoom", "IssueCharge", "HandleWebhook"])}
  {box(40, 180, 200, 120, "Adapters in", ["FastAPI routes", "DTO validation", "Auth / config"], True)}
  {box(560, 180, 200, 120, "Adapters out", ["Pey CoDi client", "Webhook verifier", "Room store"], True)}
  {arrow(240, 230, 280, 230)}
  {arrow(520, 230, 560, 230)}
  {arrow(400, 220, 400, 250)}
  {box(40, 340, 720, 90, "Frontends que consumen los puertos HTTP", [
    "apps/web /app — BackOfficeWorkbench (doble panel, tour, humo sutil)",
    "apps/web /pay/:roomId — PublicRoomPayView para participantes",
    "Landing marketing — CTAs hacia la consola live, sin simulación"
  ])}
'''
    (OUT / "hexagonal.svg").write_text(svg(800, 460, body, "Hexagonal architecture"), encoding="utf-8")


def write_context() -> None:
    body = f'''
  {label(40, 42, "Salda · Diagrama de contexto (C4 L1)", 20)}
  {label(40, 64, "Quién habla con quién en el sistema de cobro grupal CoDi", 13, MUTED, "500")}
  {box(300, 110, 200, 90, "Salda Platform", ["Web Astro/React", "API FastAPI", "Consola /app"], True)}
  {box(40, 120, 180, 80, "Operador / PyME", ["Abre consola", "Divide y cobra"])}
  {box(580, 120, 180, 80, "Participante", ["Paga leg CoDi", "Ve sala pública"])}
  {box(80, 280, 200, 90, "pey", ["API CoDi", "Webhooks HMAC"], True)}
  {box(320, 280, 200, 90, "Banxico / SPEI", ["Liquidación 24/7", "Banco ↔ banco"])}
  {box(560, 280, 200, 90, "Banca móvil", ["App CoDi del user", "Confirma pago"])}
  {arrow(220, 160, 300, 160)}
  {arrow(500, 160, 580, 160)}
  {arrow(360, 200, 180, 280, "issue")}
  {arrow(400, 200, 420, 280)}
  {arrow(450, 200, 620, 280, "pay UX")}
  {arrow(280, 310, 320, 310)}
  {arrow(520, 310, 560, 310)}
  {label(40, 410, "Límite de confianza: Salda no custodia fondos ni guarda CLABE/teléfonos completos", 12, MUTED, "500")}
'''
    (OUT / "context.svg").write_text(svg(800, 440, body, "System context"), encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    write_netting()
    write_room()
    write_codi()
    write_hexagonal()
    write_context()
    print(f"wrote 5 diagrams → {OUT}")


if __name__ == "__main__":
    main()
