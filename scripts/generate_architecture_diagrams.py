#!/usr/bin/env python3
"""Hand-authored technical SVGs for Salda architecture.

Aesthetic rules (anti–AI-diagram):
  - Flat dark field, no decorative gradients or glow
  - Hairline boxes, small radius, monospace technical labels
  - Real package / class / port names from apps/api
  - Every arrow carries a protocol or method, never vague verbs alone
  - No UI mockups, no demo names, no filler copy

Outputs (4):
  context.svg
  hexagonal.svg
  codi-flow.svg
  settlement-flow.svg

Removed (narrative / UI-ish):
  room-flow.svg
  netting-flow.svg
"""

from __future__ import annotations

from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "docs" / "diagrams"

BG = "#0c0a09"
PANEL = "#161210"
STROKE = "#4a3f36"
INK = "#ebe4dc"
DIM = "#8a7d70"
ACCENT = "#e24a00"
EDGE = "#b4532a"
OK = "#2f9e6e"

REMOVED = ("room-flow.svg", "netting-flow.svg")


def svg(w: int, h: int, body: str, title: str, desc: str) -> str:
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="t d">
  <title id="t">{title}</title>
  <desc id="d">{desc}</desc>
  <defs>
    <marker id="a" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
      <path d="M0,0 L6,3 L0,6" fill="none" stroke="{EDGE}" stroke-width="1.2"/>
    </marker>
    <style>
      .s {{ font-family: "IBM Plex Sans", "Helvetica Neue", Arial, sans-serif; }}
      .m {{ font-family: "IBM Plex Mono", "SF Mono", ui-monospace, monospace; }}
    </style>
  </defs>
  <rect width="{w}" height="{h}" fill="{BG}"/>
  {body}
</svg>
'''


def t(x: float, y: float, text: str, *, size: int = 12, fill: str = INK, weight: str = "600", mono: bool = False, anchor: str = "start") -> str:
    cls = "m" if mono else "s"
    return (
        f'<text x="{x}" y="{y}" class="{cls}" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}">{text}</text>'
    )


def rect(x: int, y: int, w: int, h: int, *, fill: str = PANEL, stroke: str = STROKE, sw: float = 1) -> str:
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


def node(x: int, y: int, w: int, h: int, title: str, lines: list[str], *, strong: bool = False) -> str:
    stroke = ACCENT if strong else STROKE
    sw = 1.25 if strong else 1
    rows = "\n".join(
        t(x + 12, y + 42 + i * 15, line, size=11, fill=DIM, weight="400", mono=True)
        for i, line in enumerate(lines)
    )
    return f"""
  {rect(x, y, w, h, stroke=stroke, sw=sw)}
  {t(x + 12, y + 22, title, size=12, fill=INK, weight="650", mono=True)}
  {rows}
"""


def hline(x1: float, y: float, x2: float, label: str) -> str:
    mid = (x1 + x2) / 2
    return f"""
  <line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" stroke="{EDGE}" stroke-width="1.15" marker-end="url(#a)"/>
  {t(mid, y - 7, label, size=10, fill=DIM, weight="400", mono=True, anchor="middle")}
"""


def vline(x: float, y1: float, y2: float, label: str) -> str:
    mid = (y1 + y2) / 2
    return f"""
  <line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}" stroke="{EDGE}" stroke-width="1.15" marker-end="url(#a)"/>
  {t(x + 8, mid + 4, label, size=10, fill=DIM, weight="400", mono=True)}
"""


def write_context() -> None:
    body = f"""
  {t(36, 36, "salda — system context", size=16, mono=True, weight="700")}
  {t(36, 56, "C4 L1 · trust boundaries and protocols", size=12, fill=DIM, weight="400", mono=True)}

  {node(36, 90, 180, 108, "operator", [
    "owns PEY credentials",
    "calls apps/api HTTP",
    "drives room creation",
  ])}
  {node(280, 84, 280, 120, "salda", [
    "apps/web  Astro+React",
    "apps/api  FastAPI",
    "payments | rooms | settlements",
  ], strong=True)}
  {node(624, 90, 180, 108, "participant", [
    "opens /pay/:roomId",
    "pays in bank CoDi UX",
    "no API keys in browser",
  ])}

  {hline(216, 140, 280, "HTTPS JSON")}
  {hline(560, 140, 624, "public room URL")}

  {node(80, 280, 220, 120, "pey  api.pey.mx", [
    "POST codi qr|push|link",
    "auth: server API key",
    "Standard Webhooks out",
  ], strong=True)}
  {node(360, 280, 220, 120, "Banxico SPEI", [
    "instant MXN rails",
    "bank → bank credit",
    "Salda holds $0",
  ])}
  {node(640, 280, 200, 120, "payer bank", [
    "CoDi challenge UI",
    "SPEI authorization",
    "status → pey",
  ])}

  {vline(340, 204, 280, "PeyGatewayPort")}
  {hline(300, 340, 360, "SPEI")}
  {hline(580, 340, 640, "present MC")}

  {t(36, 440, "secrets: PEY_API_KEY + webhook HMAC stay in apps/api process env", size=11, fill=DIM, weight="400", mono=True)}
"""
    (OUT / "context.svg").write_text(
        svg(880, 470, body, "salda system context", "C4 L1 context with pey Banxico and banks"),
        encoding="utf-8",
    )


def write_hexagonal() -> None:
    body = f"""
  {t(36, 36, "salda — hexagonal map", size=16, mono=True, weight="700")}
  {t(36, 56, "apps/api/src/salda · ports are typing.Protocol", size=12, fill=DIM, weight="400", mono=True)}

  {node(36, 90, 240, 150, "entrypoints/", [
    "payments_router.py",
    "webhooks_router.py",
    "rooms/.../router.py",
    "settlements/.../router.py",
    "security_middleware.py",
  ], strong=True)}

  {node(320, 90, 260, 150, "application/", [
    "CodiUseCases",
    "PaymentLinkUseCases",
    "WebhookUseCases",
    "rooms.use_cases",
    "OptimizeSettlement",
  ])}

  {node(624, 90, 220, 150, "domain/", [
    "PaymentCharge",
    "ClearingRoom / RoomLeg",
    "Obligation",
    "optimizer.py",
    "splitter.py",
  ], strong=True)}

  {hline(276, 160, 320, "DTO → UC")}
  {hline(580, 160, 624, "entities")}

  {node(36, 290, 270, 140, "adapters/pey + ledger", [
    "PeyGatewayAdapter",
    "PeyHttpTransport",
    "StandardWebhookVerifier",
    "MemoryPaymentLedger",
    "S3LedgerSnapshotStore?",
  ])}
  {node(330, 290, 230, 140, "adapters/rooms", [
    "InMemoryRoomRepository",
    "implements",
    "RoomRepositoryPort",
  ])}
  {node(590, 290, 254, 140, "application/ports/", [
    "PeyGatewayPort",
    "PaymentLedgerPort",
    "WebhookVerifierPort",
    "RoomRepositoryPort",
    "PresetCatalogPort",
  ], strong=True)}

  {vline(170, 240, 290, "implements")}
  {vline(720, 240, 290, "contracts")}

  {t(36, 470, "wiring: modules/*/bootstrap/providers.py — UCs never import adapters", size=11, fill=DIM, weight="400", mono=True)}
"""
    (OUT / "hexagonal.svg").write_text(
        svg(880, 500, body, "salda hexagonal map", "Ports adapters and modules in apps/api"),
        encoding="utf-8",
    )


def write_codi() -> None:
    body = f"""
  {t(36, 36, "salda — CoDi issue + confirm", size=16, mono=True, weight="700")}
  {t(36, 56, "live path only · Standard Webhooks · zero custody", size=12, fill=DIM, weight="400", mono=True)}

  {node(36, 96, 200, 100, "1  HTTP", [
    "POST /payments/codi/qr",
    "POST /payments/codi/push",
    "POST /payments/links",
  ], strong=True)}
  {node(280, 96, 220, 100, "2  CodiUseCases", [
    "_select(PeyGatewayPort)",
    "_quantize(MXN)",
    "ledger.save_charge()",
  ])}
  {node(548, 96, 260, 100, "3  PeyGatewayAdapter", [
    "PeyHttpTransport.request",
    "api.pey.mx + API key",
    "external_id on charge",
  ], strong=True)}

  {hline(236, 146, 280, "create_qr|push")}
  {hline(500, 146, 548, "gateway call")}

  {node(36, 260, 230, 110, "4  Banxico CoDi", [
    "MC presented to payer",
    "SPEI credit destination",
    "Salda not on money path",
  ])}
  {node(310, 260, 250, 110, "5  webhooks_router", [
    "POST /webhooks/pey",
    "StandardWebhookVerifier",
    "idempotent msg_id",
  ], strong=True)}
  {node(604, 260, 204, 110, "6  ledger", [
    "status → PAID",
    "RoomLeg.mark_paid",
    "maybe room SETTLED",
  ])}

  {vline(680, 196, 260, "async callback")}
  {hline(266, 315, 310, "HMAC body")}
  {hline(560, 315, 604, "transition")}

  {t(36, 410, f"fail-closed: missing webhook secret → reject  ·  upstream pey errors → typed HTTP errors", size=11, fill=DIM, weight="400", mono=True)}
  {t(36, 430, f"channels = codi_qr | codi_push | payment_link", size=11, fill=OK, weight="500", mono=True)}
"""
    (OUT / "codi-flow.svg").write_text(
        svg(860, 460, body, "salda CoDi pipeline", "Issue charge via pey and confirm with Standard Webhooks"),
        encoding="utf-8",
    )


def write_settlement() -> None:
    body = f"""
  {t(36, 36, "salda — settlement → clearing", size=16, mono=True, weight="700")}
  {t(36, 56, "domain netting then residual CoDi legs · no console UI", size=12, fill=DIM, weight="400", mono=True)}

  {t(36, 88, "settlements/", size=11, fill=ACCENT, weight="600", mono=True)}
  {node(36, 100, 210, 100, "Obligation graph", [
    "from → to → amount",
    "or SplitBill lines",
    "domain/obligation.py",
  ], strong=True)}
  {node(290, 100, 230, 100, "optimizer / splitter", [
    "collapse cycles",
    "min transfer count",
    "domain/optimizer.py",
  ])}
  {node(564, 100, 260, 100, "SettlementPlan", [
    "residual edges only",
    "input to rooms module",
    "no I/O here",
  ], strong=True)}

  {hline(246, 150, 290, "optimize()")}
  {hline(520, 150, 564, "plan")}

  {t(36, 240, "rooms/ + payments/", size=11, fill=ACCENT, weight="600", mono=True)}
  {node(36, 252, 220, 110, "ClearingRoom", [
    "POST /rooms → OPEN",
    "N × RoomLeg",
    "shareable room_id",
  ], strong=True)}
  {node(300, 252, 250, 110, "issue residual MCs", [
    "CodiUseCases per leg",
    "PeyGatewayPort live",
    "charge_id on leg",
  ])}
  {node(594, 252, 230, 110, "confirm", [
    "webhook → PAID",
    "progress_ratio",
    "1.0 ⇒ SETTLED",
  ], strong=True)}

  {hline(256, 307, 300, "create + attach")}
  {hline(550, 307, 594, "HMAC webhook")}

  {t(36, 400, "replaces prior room-flow (UI panels) and netting-flow (demo names)", size=11, fill=DIM, weight="400", mono=True)}
"""
    (OUT / "settlement-flow.svg").write_text(
        svg(860, 440, body, "salda settlement clearing", "Net obligations into ClearingRoom residual CoDi legs"),
        encoding="utf-8",
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in REMOVED:
        path = OUT / name
        if path.exists():
            path.unlink()
            print(f"removed {path}")
    write_context()
    write_hexagonal()
    write_codi()
    write_settlement()
    print(f"wrote 4 diagrams → {OUT}")


if __name__ == "__main__":
    main()
