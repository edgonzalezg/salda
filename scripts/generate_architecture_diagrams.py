#!/usr/bin/env python3
"""Hand-authored technical SVGs for Salda architecture.

Layout contract (no overlaps):
  - Fixed column/row grid with ≥88px gutters for edge labels
  - Edge labels sit in gutters only (never inside nodes)
  - Node height fits title + N lines with padding
  - Flat field, hairline boxes, real package/port names
  - No UI mockups, no demo names, no decorative filler

Outputs:
  context.svg | hexagonal.svg | codi-flow.svg | settlement-flow.svg
  internals.svg

Removed:
  room-flow.svg | netting-flow.svg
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

TITLE_H = 22
LINE_H = 16
PAD_TOP = 18
PAD_BOT = 16
GUTTER_X = 100
GUTTER_Y = 72


def node_h(n_lines: int) -> int:
    return PAD_TOP + TITLE_H + n_lines * LINE_H + PAD_BOT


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


def xml_escape(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def txt(x: float, y: float, text: str, *, size: int = 12, fill: str = INK, weight: str = "600", anchor: str = "start") -> str:
    safe = xml_escape(text)
    return (
        f'<text x="{x}" y="{y}" class="m" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}">{safe}</text>'
    )


def node(x: int, y: int, w: int, title: str, lines: list[str], *, strong: bool = False) -> str:
    h = node_h(len(lines))
    stroke = ACCENT if strong else STROKE
    sw = 1.25 if strong else 1
    rows = "\n".join(
        txt(x + 14, y + PAD_TOP + TITLE_H + i * LINE_H, line, size=11, fill=DIM, weight="400")
        for i, line in enumerate(lines)
    )
    return f'''
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{PANEL}" stroke="{stroke}" stroke-width="{sw}"/>
  {txt(x + 14, y + PAD_TOP + 2, title, size=12, fill=INK, weight="650")}
  {rows}
'''


def h_edge(x1: int, y: int, x2: int, label: str) -> str:
    """Horizontal connector; label centered in gutter, well above the stroke."""
    mid = (x1 + x2) / 2
    return f'''
  <line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" stroke="{EDGE}" stroke-width="1.15" marker-end="url(#a)"/>
  {txt(mid, y - 10, label, size=10, fill=DIM, weight="400", anchor="middle")}
'''


def v_edge(x: int, y1: int, y2: int, label: str, *, label_side: str = "right") -> str:
    """Vertical connector; label parked beside the gutter, not on the line."""
    mid = (y1 + y2) / 2 + 4
    lx = x + 10 if label_side == "right" else x - 10
    anchor = "start" if label_side == "right" else "end"
    return f'''
  <line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}" stroke="{EDGE}" stroke-width="1.15" marker-end="url(#a)"/>
  {txt(lx, mid, label, size=10, fill=DIM, weight="400", anchor=anchor)}
'''


def write_context() -> None:
    # Row 1 actors. Row 2 infra aligned under salda→pey vertical.
    w1, w2, w3 = 200, 300, 200
    x1, x2, x3 = 40, 40 + w1 + GUTTER_X, 40 + w1 + GUTTER_X + w2 + GUTTER_X
    y1 = 88
    lines1 = ["owns PEY credentials", "calls apps/api HTTP", "drives room creation"]
    lines2 = ["apps/web  Astro+React", "apps/api  FastAPI", "payments | rooms | settlements"]
    lines3 = ["opens /pay/:roomId", "pays in bank CoDi UX", "no API keys in browser"]
    h1 = max(node_h(len(lines1)), node_h(len(lines2)), node_h(len(lines3)))

    y2 = y1 + h1 + GUTTER_Y
    bw = 260
    # pey centered under salda so the vertical edge lands cleanly
    bx1 = x2 + (w2 - bw) // 2
    bx2 = bx1 + bw + GUTTER_X
    bx3 = bx2 + bw + GUTTER_X
    bl1 = ["POST codi qr|push|link", "auth: server API key", "Standard Webhooks out"]
    bl2 = ["instant MXN rails", "bank → bank credit", "Salda holds $0"]
    bl3 = ["CoDi challenge UI", "SPEI authorization", "status → pey"]
    h2 = node_h(len(bl1))

    canvas_w = max(x3 + w3, bx3 + bw) + 40
    canvas_h = y2 + h2 + 56
    pey_cx = bx1 + bw // 2

    body = f'''
  {txt(40, 36, "salda — system context", size=16, weight="700")}
  {txt(40, 56, "C4 L1 · trust boundaries and protocols", size=12, fill=DIM, weight="400")}

  {node(x1, y1, w1, "operator", lines1)}
  {node(x2, y1, w2, "salda", lines2, strong=True)}
  {node(x3, y1, w3, "participant", lines3)}

  {h_edge(x1 + w1, y1 + h1 // 2, x2, "HTTPS JSON")}
  {h_edge(x2 + w2, y1 + h1 // 2, x3, "public room URL")}

  {node(bx1, y2, bw, "pey  api.pey.mx", bl1, strong=True)}
  {node(bx2, y2, bw, "Banxico SPEI", bl2)}
  {node(bx3, y2, bw, "payer bank", bl3)}

  {v_edge(pey_cx, y1 + h1, y2, "PeyGatewayPort", label_side="right")}
  {h_edge(bx1 + bw, y2 + h2 // 2, bx2, "SPEI")}
  {h_edge(bx2 + bw, y2 + h2 // 2, bx3, "present MC")}

  {txt(40, canvas_h - 20, "secrets: PEY_API_KEY + webhook HMAC stay in apps/api process env", size=11, fill=DIM, weight="400")}
'''
    (OUT / "context.svg").write_text(
        svg(canvas_w, canvas_h, body, "salda system context", "C4 L1 context with pey Banxico and banks"),
        encoding="utf-8",
    )


def write_hexagonal() -> None:
    col_w = 260
    x1, x2, x3 = 40, 40 + col_w + GUTTER_X, 40 + 2 * (col_w + GUTTER_X)
    y1 = 88

    e_lines = [
        "payments_router.py",
        "webhooks_router.py",
        "rooms/.../router.py",
        "settlements/.../router.py",
        "security_middleware.py",
    ]
    a_lines = [
        "CodiUseCases",
        "PaymentLinkUseCases",
        "WebhookUseCases",
        "rooms.use_cases",
        "OptimizeSettlement",
    ]
    d_lines = [
        "PaymentCharge",
        "ClearingRoom / RoomLeg",
        "Obligation",
        "optimizer.py",
        "splitter.py",
    ]
    h1 = node_h(len(e_lines))

    y2 = y1 + h1 + GUTTER_Y
    p_lines = [
        "PeyGatewayAdapter",
        "PeyHttpTransport",
        "StandardWebhookVerifier",
        "MemoryPaymentLedger",
        "S3LedgerSnapshotStore?",
    ]
    r_lines = [
        "InMemoryRoomRepository",
        "implements RoomRepositoryPort",
    ]
    port_lines = [
        "PeyGatewayPort",
        "PaymentLedgerPort",
        "WebhookVerifierPort",
        "RoomRepositoryPort",
        "PresetCatalogPort",
    ]
    # Pad shorter columns to same visual band via node_h of max lines
    h2 = node_h(max(len(p_lines), len(r_lines), len(port_lines)))

    canvas_w = x3 + col_w + 40
    canvas_h = y2 + h2 + 56

    body = f'''
  {txt(40, 36, "salda — hexagonal map", size=16, weight="700")}
  {txt(40, 56, "apps/api/src/salda · ports are typing.Protocol", size=12, fill=DIM, weight="400")}

  {node(x1, y1, col_w, "entrypoints/", e_lines, strong=True)}
  {node(x2, y1, col_w, "application/", a_lines)}
  {node(x3, y1, col_w, "domain/", d_lines, strong=True)}

  {h_edge(x1 + col_w, y1 + h1 // 2, x2, "DTO → UC")}
  {h_edge(x2 + col_w, y1 + h1 // 2, x3, "entities")}

  {node(x1, y2, col_w, "adapters/pey + ledger", p_lines)}
  {_node_fixed(x2, y2, col_w, h2, "adapters/rooms", r_lines)}
  {node(x3, y2, col_w, "application/ports/", port_lines, strong=True)}

  {v_edge(x1 + col_w // 2, y1 + h1, y2, "implements", label_side="right")}
  {v_edge(x3 + col_w // 2, y1 + h1, y2, "contracts", label_side="left")}

  {txt(40, canvas_h - 20, "wiring: modules/*/bootstrap/providers.py — UCs never import adapters", size=11, fill=DIM, weight="400")}
'''
    (OUT / "hexagonal.svg").write_text(
        svg(canvas_w, canvas_h, body, "salda hexagonal map", "Ports adapters and modules in apps/api"),
        encoding="utf-8",
    )


def _node_fixed(x: int, y: int, w: int, h: int, title: str, lines: list[str], *, strong: bool = False) -> str:
    stroke = ACCENT if strong else STROKE
    sw = 1.25 if strong else 1
    rows = "\n".join(
        txt(x + 14, y + PAD_TOP + TITLE_H + i * LINE_H, line, size=11, fill=DIM, weight="400")
        for i, line in enumerate(lines)
    )
    return f'''
  <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{PANEL}" stroke="{stroke}" stroke-width="{sw}"/>
  {txt(x + 14, y + PAD_TOP + 2, title, size=12, fill=INK, weight="650")}
  {rows}
'''


def write_codi() -> None:
    # Two rows of three; gutters wide enough for long edge labels.
    col_w = 280
    x1, x2, x3 = 40, 40 + col_w + GUTTER_X, 40 + 2 * (col_w + GUTTER_X)
    y1 = 88

    r1 = [
        (x1, "1  HTTP", ["POST /payments/codi/qr", "POST /payments/codi/push", "POST /payments/links"], True),
        (x2, "2  CodiUseCases", ["_select(PeyGatewayPort)", "_quantize(MXN)", "ledger.save_charge()"], False),
        (x3, "3  PeyGatewayAdapter", ["PeyHttpTransport.request", "api.pey.mx + API key", "external_id on charge"], True),
    ]
    h1 = node_h(3)
    y2 = y1 + h1 + GUTTER_Y
    r2 = [
        (x1, "4  Banxico CoDi", ["MC presented to payer", "SPEI credit destination", "Salda not on money path"], False),
        (x2, "5  webhooks_router", ["POST /webhooks/pey", "StandardWebhookVerifier", "idempotent msg_id"], True),
        (x3, "6  ledger", ["status → PAID", "RoomLeg.mark_paid", "maybe room SETTLED"], False),
    ]
    h2 = node_h(3)
    canvas_w = x3 + col_w + 40
    canvas_h = y2 + h2 + 72

    nodes = "\n".join(node(x, y1, col_w, title, lines, strong=strong) for x, title, lines, strong in r1)
    nodes2 = "\n".join(node(x, y2, col_w, title, lines, strong=strong) for x, title, lines, strong in r2)

    body = f'''
  {txt(40, 36, "salda — CoDi issue + confirm", size=16, weight="700")}
  {txt(40, 56, "live path only · Standard Webhooks · zero custody", size=12, fill=DIM, weight="400")}

  {nodes}
  {h_edge(x1 + col_w, y1 + h1 // 2, x2, "create_qr | push")}
  {h_edge(x2 + col_w, y1 + h1 // 2, x3, "gateway.call")}

  {nodes2}
  {v_edge(x3 + col_w // 2, y1 + h1, y2, "async callback", label_side="left")}
  {h_edge(x1 + col_w, y2 + h2 // 2, x2, "HMAC body")}
  {h_edge(x2 + col_w, y2 + h2 // 2, x3, "transition")}

  {txt(40, canvas_h - 36, "fail-closed: missing webhook secret → reject · upstream pey errors → typed HTTP", size=11, fill=DIM, weight="400")}
  {txt(40, canvas_h - 16, "channels = codi_qr | codi_push | payment_link", size=11, fill=OK, weight="500")}
'''
    (OUT / "codi-flow.svg").write_text(
        svg(canvas_w, canvas_h, body, "salda CoDi pipeline", "Issue charge via pey and confirm with Standard Webhooks"),
        encoding="utf-8",
    )


def write_settlement() -> None:
    col_w = 280
    x1, x2, x3 = 40, 40 + col_w + GUTTER_X, 40 + 2 * (col_w + GUTTER_X)
    band = 78
    y1 = band + 16

    top = [
        (x1, "Obligation graph", ["from → to → amount", "or SplitBill lines", "domain/obligation.py"], True),
        (x2, "optimizer / splitter", ["collapse cycles", "min transfer count", "domain/optimizer.py"], False),
        (x3, "SettlementPlan", ["residual edges only", "input to rooms module", "no I/O here"], True),
    ]
    h1 = node_h(3)
    y2 = y1 + h1 + GUTTER_Y + 24
    bottom = [
        (x1, "ClearingRoom", ["POST /rooms → OPEN", "N × RoomLeg", "shareable room_id"], True),
        (x2, "issue residual MCs", ["CodiUseCases per leg", "PeyGatewayPort live", "charge_id on leg"], False),
        (x3, "confirm", ["webhook → PAID", "progress_ratio", "1.0 ⇒ SETTLED"], True),
    ]
    h2 = node_h(3)
    canvas_w = x3 + col_w + 40
    canvas_h = y2 + h2 + 56

    nodes1 = "\n".join(node(x, y1, col_w, title, lines, strong=strong) for x, title, lines, strong in top)
    nodes2 = "\n".join(node(x, y2, col_w, title, lines, strong=strong) for x, title, lines, strong in bottom)

    body = f'''
  {txt(40, 36, "salda — settlement → clearing", size=16, weight="700")}
  {txt(40, 56, "domain netting then residual CoDi legs", size=12, fill=DIM, weight="400")}
  {txt(40, band, "settlements/", size=11, fill=ACCENT, weight="600")}

  {nodes1}
  {h_edge(x1 + col_w, y1 + h1 // 2, x2, "optimize()")}
  {h_edge(x2 + col_w, y1 + h1 // 2, x3, "plan")}

  {txt(40, y2 - 18, "rooms/ + payments/", size=11, fill=ACCENT, weight="600")}
  {nodes2}
  {h_edge(x1 + col_w, y2 + h2 // 2, x2, "create + attach")}
  {h_edge(x2 + col_w, y2 + h2 // 2, x3, "HMAC webhook")}

  {txt(40, canvas_h - 20, "pipeline ends when progress_ratio = 1.0 → room SETTLED", size=11, fill=DIM, weight="400")}
'''
    (OUT / "settlement-flow.svg").write_text(
        svg(canvas_w, canvas_h, body, "salda settlement clearing", "Net obligations into ClearingRoom residual CoDi legs"),
        encoding="utf-8",
    )


def write_internals() -> None:
    """Who does what inside Salda: actors, clients, modules, adapters."""
    col_w = 300
    x1, x2, x3 = 40, 40 + col_w + GUTTER_X, 40 + 2 * (col_w + GUTTER_X)
    band1 = 78
    y1 = band1 + 14

    # Row 1 — actors + web surfaces (no UI chrome; routes/features only)
    r1 = [
        (x1, "operator", ["issues rooms & charges", "holds PEY_API_KEY (server)", "uses apps/web /app"], False),
        (x2, "apps/web", ["Astro pages + React islands", "/app  features/* console", "/pay/:roomId  public room"], True),
        (x3, "participant", ["opens shared room URL", "pays in bank CoDi UX", "never sees API secrets"], False),
    ]
    h1 = node_h(3)

    band2 = y1 + h1 + 28
    y2 = band2 + 14
    # Row 2 — FastAPI modules (what is implemented)
    r2 = [
        (
            x1,
            "modules/settlements",
            [
                "SettlementUseCases",
                "optimizer.py · splitter.py",
                "StaticPresetCatalogAdapter",
                "POST /api/settlements/*",
            ],
            True,
        ),
        (
            x2,
            "modules/rooms",
            [
                "RoomUseCases · ClearingRoom",
                "MemoryRoomRepository",
                "WS room progress feed",
                "POST /api/rooms · /pay data",
            ],
            True,
        ),
        (
            x3,
            "modules/payments",
            [
                "CodiUseCases · PaymentLinkUC",
                "WebhookUseCases",
                "PeyGatewayAdapter + ledger",
                "POST /payments · /webhooks/pey",
            ],
            True,
        ),
    ]
    h2 = node_h(4)

    band3 = y2 + h2 + 28
    y3 = band3 + 14
    # Row 3 — shared runtime + external rail
    r3 = [
        (
            x1,
            "shared/ runtime",
            [
                "SecurityMiddleware · rate_limit",
                "health readiness probe",
                "EventBus InMemory | NATS JS",
                "ChargePaid → RoomUpdated",
            ],
            False,
        ),
        (
            x2,
            "composition root",
            [
                "salda.main:create_app()",
                "modules/*/bootstrap/providers",
                "wires ports → adapters",
                "live PeyGateway by default",
            ],
            True,
        ),
        (
            x3,
            "pey · Banxico rail",
            [
                "api.pey.mx CoDi endpoints",
                "Standard Webhooks HMAC",
                "SPEI bank → bank credit",
                "Salda holds $0",
            ],
            False,
        ),
    ]
    h3 = node_h(4)

    canvas_w = x3 + col_w + 40
    canvas_h = y3 + h3 + 56

    n1 = "\n".join(node(x, y1, col_w, title, lines, strong=strong) for x, title, lines, strong in r1)
    n2 = "\n".join(node(x, y2, col_w, title, lines, strong=strong) for x, title, lines, strong in r2)
    n3 = "\n".join(node(x, y3, col_w, title, lines, strong=strong) for x, title, lines, strong in r3)

    body = f'''
  {txt(40, 36, "salda — internal architecture", size=16, weight="700")}
  {txt(40, 56, "who does what · what is implemented · how pieces connect", size=12, fill=DIM, weight="400")}

  {txt(40, band1, "actors + clients", size=11, fill=ACCENT, weight="600")}
  {n1}
  {h_edge(x1 + col_w, y1 + h1 // 2, x2, "drives /app")}
  {h_edge(x2 + col_w, y1 + h1 // 2, x3, "serves /pay")}

  {txt(40, band2, "apps/api modules (implemented)", size=11, fill=ACCENT, weight="600")}
  {n2}
  {v_edge(x2 + col_w // 2, y1 + h1, y2, "HTTPS /api/*", label_side="right")}
  {h_edge(x1 + col_w, y2 + h2 // 2, x2, "residual → room")}
  {h_edge(x2 + col_w, y2 + h2 // 2, x3, "issue MC / leg")}

  {txt(40, band3, "runtime + external rail", size=11, fill=ACCENT, weight="600")}
  {n3}
  {v_edge(x1 + col_w // 2, y2 + h2, y3, "events + middleware", label_side="right")}
  {v_edge(x2 + col_w // 2, y2 + h2, y3, "providers.py", label_side="right")}
  {v_edge(x3 + col_w // 2, y2 + h2, y3, "PeyGatewayPort", label_side="left")}
  {h_edge(x2 + col_w, y3 + h3 // 2, x3, "live HTTP + webhook")}

  {txt(40, canvas_h - 20, "money path stays outside Salda; modules only orchestrate state + pey calls", size=11, fill=DIM, weight="400")}
'''
    (OUT / "internals.svg").write_text(
        svg(canvas_w, canvas_h, body, "salda internal architecture", "Actors clients modules adapters and pey rail"),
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
    write_internals()
    print(f"wrote 5 diagrams → {OUT}")


if __name__ == "__main__":
    main()
