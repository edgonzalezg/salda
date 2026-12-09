#!/usr/bin/env python3
"""Salda architecture SVGs — hierarchical trees with smart connectors.

Rules:
  - Root at top; children below; leaves at the bottom
  - Rounded rect nodes; edge labels in small sober chips
  - Connectors default to straight; Bezier only if a straight segment would hit a node
  - Gutters large enough that nodes, labels and edges never overlap
  - Real package/port/subject names; no UI mockups; no AI filler

Outputs: context | hexagonal | codi-flow | settlement-flow | internals
Discarded: room-flow | netting-flow | nats-flow | internal-errors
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

REMOVED = (
    "room-flow.svg",
    "netting-flow.svg",
    "nats-flow.svg",
    "internal-errors.svg",
)

TITLE_H = 20
LINE_H = 15
PAD_TOP = 16
PAD_BOT = 14
RX = 10
# Vertical gap between layers (curve + label live here)
LAYER_GAP = 88
# Horizontal gap between sibling nodes
SIB_GAP = 56


def xml_escape(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def node_h(n_lines: int) -> int:
    return PAD_TOP + TITLE_H + max(n_lines, 1) * LINE_H + PAD_BOT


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
      .m {{ font-family: "IBM Plex Mono", "SF Mono", ui-monospace, monospace; }}
    </style>
  </defs>
  <rect width="{w}" height="{h}" fill="{BG}"/>
  {body}
</svg>
'''


def txt(
    x: float,
    y: float,
    text: str,
    *,
    size: int = 12,
    fill: str = INK,
    weight: str = "600",
    anchor: str = "start",
) -> str:
    safe = xml_escape(text)
    return (
        f'<text x="{x}" y="{y}" class="m" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}">{safe}</text>'
    )


class Box:
    __slots__ = ("x", "y", "w", "h", "title", "lines", "strong", "markup")

    def __init__(
        self,
        x: int,
        y: int,
        w: int,
        title: str,
        lines: list[str],
        *,
        strong: bool = False,
    ) -> None:
        self.x = x
        self.y = y
        self.w = w
        self.h = node_h(len(lines))
        self.title = title
        self.lines = lines
        self.strong = strong
        stroke = ACCENT if strong else STROKE
        sw = 1.35 if strong else 1.05
        rows = "\n".join(
            txt(x + 14, y + PAD_TOP + TITLE_H + i * LINE_H, line, size=11, fill=DIM, weight="400")
            for i, line in enumerate(lines)
        )
        self.markup = f'''
  <rect x="{x}" y="{y}" width="{w}" height="{self.h}" rx="{RX}" fill="{PANEL}" stroke="{stroke}" stroke-width="{sw}"/>
  {txt(x + 14, y + PAD_TOP + 1, title, size=12, fill=INK, weight="650")}
  {rows}
'''

    @property
    def cx(self) -> int:
        return self.x + self.w // 2

    @property
    def top(self) -> int:
        return self.y

    @property
    def bottom(self) -> int:
        return self.y + self.h


LINK_STATS = {"straight": 0, "curved": 0}


def edge_label(cx: float, cy: float, label: str) -> str:
    """Small sober chip so edge text is distinct from the connector."""
    if not label:
        return ""
    tw = max(28, int(len(label) * 6.1) + 16)
    th = 18
    x = cx - tw / 2
    y = cy - th / 2
    return f'''
  <rect x="{x:.1f}" y="{y:.1f}" width="{tw}" height="{th}" rx="4" fill="{BG}" stroke="{STROKE}" stroke-width="1"/>
  {txt(cx, cy + 3.5, label, size=10, fill=DIM, weight="500", anchor="middle")}
'''


def _segment_hits_box(x1: float, y1: float, x2: float, y2: float, box: Box, pad: int = 5) -> bool:
    steps = 36
    for i in range(1, steps):
        t = i / steps
        x = x1 + (x2 - x1) * t
        y = y1 + (y2 - y1) * t
        if box.x - pad <= x <= box.x + box.w + pad and box.y - pad <= y <= box.y + box.h + pad:
            return True
    return False


def link(parent: Box, child: Box, label: str = "", *, obstacles: list[Box] | None = None) -> str:
    """Straight by default; cubic Bezier only if a straight run would hit another node."""
    x1, y1 = float(parent.cx), float(parent.bottom)
    x2, y2 = float(child.cx), float(child.top)
    need_curve = False
    if obstacles:
        for box in obstacles:
            if box is parent or box is child:
                continue
            if _segment_hits_box(x1, y1, x2, y2, box):
                need_curve = True
                break
    elif abs(x2 - x1) > 16:
        need_curve = True

    mid_x = (x1 + x2) / 2
    mid_y = (y1 + y2) / 2
    tip = edge_label(mid_x, mid_y, label)

    if need_curve:
        LINK_STATS["curved"] += 1
        dy = max(y2 - y1, 40)
        c1y = y1 + dy * 0.45
        c2y = y2 - dy * 0.45
        sign = 1.0 if x2 >= x1 else -1.0
        bend = 32.0
        c1x = x1 + bend * sign * 0.35
        c2x = x2 - bend * sign * 0.35
        return f'''
  <path d="M{x1} {y1} C{c1x} {c1y} {c2x} {c2y} {x2} {y2}" fill="none" stroke="{EDGE}" stroke-width="1.25" marker-end="url(#a)"/>
  {tip}
'''

    LINK_STATS["straight"] += 1
    return f'''
  <path d="M{x1} {y1} L{x2} {y2}" fill="none" stroke="{EDGE}" stroke-width="1.25" marker-end="url(#a)"/>
  {tip}
'''


def place_row(y: int, widths: list[int], canvas_pad: int = 48) -> list[int]:
    """Return x origins for equal-spaced siblings across available width."""
    n = len(widths)
    total_w = sum(widths) + SIB_GAP * (n - 1)
    # Caller sets canvas; we center the row starting at canvas_pad if tighter
    start = canvas_pad
    xs: list[int] = []
    x = start
    for i, w in enumerate(widths):
        xs.append(x)
        x += w + SIB_GAP
    return xs


def assert_no_overlap(boxes: list[Box]) -> None:
    for i, a in enumerate(boxes):
        for b in boxes[i + 1 :]:
            if a.x < b.x + b.w and a.x + a.w > b.x and a.y < b.y + b.h and a.y + a.h > b.y:
                raise RuntimeError(f"node overlap: {a.title!r} vs {b.title!r}")


def write_context() -> None:
    """Tree: Salda root → operator | participant | pey → Banxico | bank."""
    root_w = 300
    cw = 230
    canvas_pad = 48
    y0 = 92
    boxes: list[Box] = []
    parts: list[str] = [
        txt(40, 34, "salda — system context (tree)", size=16, weight="700"),
        txt(40, 54, "root platform · curved branches to actors and rails", size=12, fill=DIM, weight="400"),
    ]

    row1_total = 3 * cw + 2 * SIB_GAP
    root_x = canvas_pad + (row1_total - root_w) // 2
    root = Box(root_x, y0, root_w, "Salda platform", [
        "apps/web Astro+React",
        "apps/api FastAPI",
        "payments | rooms | settlements",
    ], strong=True)
    boxes.append(root)
    parts.append(root.markup)

    y1 = root.bottom + LAYER_GAP
    xs = place_row(y1, [cw, cw, cw], canvas_pad)
    children = [
        Box(xs[0], y1, cw, "operator", ["owns PEY credentials", "HTTPS JSON → API", "drives rooms"]),
        Box(xs[1], y1, cw, "participant", ["opens /pay/:roomId", "pays in bank CoDi", "no API keys"]),
        Box(xs[2], y1, cw, "pey api.pey.mx", ["CoDi QR · Push · link", "API key server-only", "Standard Webhooks"], strong=True),
    ]
    boxes.extend(children)
    for c in children:
        parts.append(c.markup)
    parts.append(link(root, children[0], "HTTPS", obstacles=boxes))
    parts.append(link(root, children[1], "/pay", obstacles=boxes))
    parts.append(link(root, children[2], "PeyGateway", obstacles=boxes))

    y2 = max(c.bottom for c in children) + LAYER_GAP
    # Subtree under pey only
    leaf_w = 220
    leaf_xs = [children[2].cx - leaf_w - SIB_GAP // 2, children[2].cx + SIB_GAP // 2]
    # Keep leaves inside canvas
    leaf_xs[0] = max(canvas_pad, leaf_xs[0])
    leaves = [
        Box(leaf_xs[0], y2, leaf_w, "Banxico SPEI", ["instant MXN rails", "bank → bank", "Salda holds $0"]),
        Box(leaf_xs[1], y2, leaf_w, "payer bank", ["CoDi challenge", "SPEI authorize", "status → pey"]),
    ]
    boxes.extend(leaves)
    for leaf in leaves:
        parts.append(leaf.markup)
    parts.append(link(children[2], leaves[0], "SPEI", obstacles=boxes))
    parts.append(link(children[2], leaves[1], "present", obstacles=boxes))

    assert_no_overlap(boxes)
    canvas_w = max(b.x + b.w for b in boxes) + canvas_pad
    canvas_h = max(b.bottom for b in boxes) + 52
    parts.append(txt(40, canvas_h - 18, "leaves = external money path; Salda never custodies funds", size=11, fill=DIM, weight="400"))
    (OUT / "context.svg").write_text(
        svg(canvas_w, canvas_h, "\n".join(parts), "salda system context tree", "C4 L1 curved tree"),
        encoding="utf-8",
    )


def write_hexagonal() -> None:
    """Vertical trunk: entry → app → domain, then curved fan to adapters/ports."""
    w = 260
    canvas_pad = 48
    y0 = 92
    boxes: list[Box] = []
    parts: list[str] = [
        txt(40, 34, "salda — hexagonal map (tree)", size=16, weight="700"),
        txt(40, 54, "inward dependency trunk · curved fan to adapters", size=12, fill=DIM, weight="400"),
    ]

    trunk_x = 370
    entry = Box(trunk_x, y0, w, "entrypoints/", [
        "payments_router",
        "webhooks_router",
        "rooms · settlements",
        "security_middleware",
    ], strong=True)
    boxes.append(entry)
    parts.append(entry.markup)

    y1 = entry.bottom + LAYER_GAP
    app = Box(trunk_x, y1, w, "application/", [
        "CodiUseCases",
        "WebhookUseCases",
        "RoomUseCases",
        "OptimizeSettlement",
    ])
    boxes.append(app)
    parts.append(app.markup)
    parts.append(link(entry, app, "DTO → UC", obstacles=boxes))

    y2 = app.bottom + LAYER_GAP
    domain = Box(trunk_x, y2, w, "domain/", [
        "PaymentCharge",
        "ClearingRoom / RoomLeg",
        "Obligation · SettlementPlan",
        "optimizer · splitter",
    ], strong=True)
    boxes.append(domain)
    parts.append(domain.markup)
    parts.append(link(app, domain, "entities", obstacles=boxes))

    y3 = domain.bottom + LAYER_GAP
    xs = place_row(y3, [w, w, w], canvas_pad)
    leaves = [
        Box(xs[0], y3, w, "adapters/pey+ledger", [
            "PeyGatewayAdapter",
            "PeyHttpTransport",
            "StandardWebhookVerifier",
            "MemoryPaymentLedger",
        ]),
        Box(xs[1], y3, w, "adapters/rooms", [
            "InMemoryRoomRepository",
            "implements RoomRepositoryPort",
        ]),
        Box(xs[2], y3, w, "application/ports/", [
            "PeyGatewayPort",
            "PaymentLedgerPort",
            "WebhookVerifierPort",
            "RoomRepositoryPort",
        ], strong=True),
    ]
    boxes.extend(leaves)
    for leaf in leaves:
        parts.append(leaf.markup)
    parts.append(link(domain, leaves[0], "out", obstacles=boxes))
    parts.append(link(domain, leaves[1], "out", obstacles=boxes))
    parts.append(link(domain, leaves[2], "contracts", obstacles=boxes))

    assert_no_overlap(boxes)
    canvas_w = max(b.x + b.w for b in boxes) + canvas_pad
    canvas_h = max(b.bottom for b in boxes) + 52
    parts.append(
        txt(40, canvas_h - 18, "wiring: modules/*/bootstrap/providers.py — UCs never import adapters", size=11, fill=DIM, weight="400")
    )
    (OUT / "hexagonal.svg").write_text(
        svg(canvas_w, canvas_h, "\n".join(parts), "salda hexagonal tree", "Clean Architecture curved tree"),
        encoding="utf-8",
    )


def write_codi() -> None:
    """Single trunk chain with curved links between steps."""
    w = 340
    x = 330
    y = 92
    boxes: list[Box] = []
    parts: list[str] = [
        txt(40, 34, "salda — CoDi pipeline (tree)", size=16, weight="700"),
        txt(40, 54, "single trunk · curved issue → confirm chain", size=12, fill=DIM, weight="400"),
    ]
    steps = [
        ("1  HTTP", ["POST /payments/codi/qr|push", "POST /payments/links", "DTO validation"], True, "command"),
        ("2  CodiUseCases", ["_select(PeyGatewayPort)", "_quantize(MXN)", "ledger.save_charge()"], False, "UC"),
        ("3  PeyGatewayAdapter", ["PeyHttpTransport → api.pey.mx", "API key header", "external_id on charge"], True, "gateway"),
        ("4  Banxico CoDi / SPEI", ["MC to payer bank", "credit destination", "Salda off money path"], False, "rails"),
        ("5  webhooks_router", ["POST /webhooks/pey", "StandardWebhookVerifier", "idempotent msg_id"], True, "HMAC"),
        ("6  ledger / room", ["status → PAID", "RoomLeg.mark_paid", "maybe room SETTLED"], False, "state"),
    ]
    prev: Box | None = None
    for title, lines, strong, edge in steps:
        box = Box(x, y, w, title, lines, strong=strong)
        boxes.append(box)
        parts.append(box.markup)
        if prev is not None:
            parts.append(link(prev, box, edge, obstacles=boxes))
        y = box.bottom + LAYER_GAP
        prev = box

    assert_no_overlap(boxes)
    canvas_w = 1000
    canvas_h = boxes[-1].bottom + 52
    parts.append(
        txt(40, canvas_h - 18, "channels = codi_qr | codi_push | payment_link · fail-closed without webhook secret", size=11, fill=OK, weight="500")
    )
    (OUT / "codi-flow.svg").write_text(
        svg(canvas_w, canvas_h, "\n".join(parts), "salda CoDi tree", "Curved CoDi issue/confirm trunk"),
        encoding="utf-8",
    )


def write_settlement() -> None:
    """Trunk netting then curved fan to clearing leaves."""
    trunk_w = 320
    leaf_w = 250
    canvas_pad = 48
    y = 92
    boxes: list[Box] = []
    parts: list[str] = [
        txt(40, 34, "salda — settlement → clearing (tree)", size=16, weight="700"),
        txt(40, 54, "domain trunk · curved fan into rooms/payments leaves", size=12, fill=DIM, weight="400"),
    ]

    # Center trunk over three leaves
    row_w = 3 * leaf_w + 2 * SIB_GAP
    trunk_x = canvas_pad + (row_w - trunk_w) // 2

    trunk_steps = [
        ("1  Obligation graph", ["from → to → amount", "or SplitBill lines", "domain/obligation.py"], True, ""),
        ("2  optimizer / splitter", ["collapse cycles", "min transfer count", "domain/optimizer.py"], False, "optimize()"),
        ("3  SettlementPlan", ["residual edges only", "RoomLeg candidates", "no I/O here"], True, "plan"),
    ]
    prev: Box | None = None
    for title, lines, strong, edge in trunk_steps:
        box = Box(trunk_x, y, trunk_w, title, lines, strong=strong)
        boxes.append(box)
        parts.append(box.markup)
        if prev is not None:
            parts.append(link(prev, box, edge, obstacles=boxes))
        y = box.bottom + LAYER_GAP
        prev = box

    assert prev is not None
    xs = place_row(y, [leaf_w, leaf_w, leaf_w], canvas_pad)
    leaves = [
        Box(xs[0], y, leaf_w, "4  ClearingRoom", ["POST /rooms → OPEN", "N × RoomLeg", "shareable room_id"], strong=True),
        Box(xs[1], y, leaf_w, "5  issue residual MCs", ["CodiUseCases per leg", "PeyGatewayPort live", "charge_id on leg"]),
        Box(xs[2], y, leaf_w, "6  confirm SETTLED", ["webhook → PAID", "progress_ratio", "1.0 ⇒ SETTLED"], strong=True),
    ]
    boxes.extend(leaves)
    for leaf in leaves:
        parts.append(leaf.markup)
    parts.append(link(prev, leaves[0], "create", obstacles=boxes))
    parts.append(link(prev, leaves[1], "issue", obstacles=boxes))
    parts.append(link(prev, leaves[2], "confirm", obstacles=boxes))

    assert_no_overlap(boxes)
    canvas_w = max(b.x + b.w for b in boxes) + canvas_pad
    canvas_h = max(b.bottom for b in boxes) + 52
    parts.append(
        txt(40, canvas_h - 18, "pipeline ends when progress_ratio = 1.0 → room SETTLED", size=11, fill=DIM, weight="400")
    )
    (OUT / "settlement-flow.svg").write_text(
        svg(canvas_w, canvas_h, "\n".join(parts), "salda settlement tree", "Curved settlement to clearing tree"),
        encoding="utf-8",
    )


def write_internals() -> None:
    """Unified internals: top-down curved tree; event path is a vertical trunk leaf."""
    w = 260
    canvas_pad = 48
    y0 = 92
    boxes: list[Box] = []
    parts: list[str] = [
        txt(40, 34, "salda — internal architecture (tree)", size=16, weight="700"),
        txt(40, 54, "one curved tree: actors · stack · modules · NATS · pey", size=12, fill=DIM, weight="400"),
    ]

    row_w = 3 * w + 2 * SIB_GAP
    root_w = 320
    root_x = canvas_pad + (row_w - root_w) // 2
    root = Box(root_x, y0, root_w, "salda monorepo", [
        "apps/web · Astro + React",
        "apps/api · FastAPI hexagonal",
        "infra/compose · nats:2.12",
    ], strong=True)
    boxes.append(root)
    parts.append(root.markup)

    y1 = root.bottom + LAYER_GAP
    xs1 = place_row(y1, [w, w, w], canvas_pad)
    l1 = [
        Box(xs1[0], y1, w, "operator", ["drives /app", "PEY secrets server-side", "HTTPS → API"]),
        Box(xs1[1], y1, w, "orchestrator", ["create_app() + lifespan", "bus → payments → rooms", "no Temporal/Celery"], strong=True),
        Box(xs1[2], y1, w, "participant", ["/pay/:roomId", "bank CoDi UX", "WS progress"]),
    ]
    boxes.extend(l1)
    for b in l1:
        parts.append(b.markup)
    parts.append(link(root, l1[0], "HTTPS", obstacles=boxes))
    parts.append(link(root, l1[1], "compose", obstacles=boxes))
    parts.append(link(root, l1[2], "/pay", obstacles=boxes))

    y2 = max(b.bottom for b in l1) + LAYER_GAP
    xs2 = place_row(y2, [w, w, w], canvas_pad)
    l2 = [
        Box(xs2[0], y2, w, "runtime stack", ["Python ≥3.14 · uv", "FastAPI + uvicorn", "httpx · pydantic-settings", "boto3 snapshots"], strong=True),
        Box(xs2[1], y2, w, "EventBusPort / NATS", ["NatsJetStreamEventBus", "stream SALDA_PAYMENTS", "or InMemoryEventBus", "event_catalog.py"], strong=True),
        Box(xs2[2], y2, w, "pey · Banxico rail", ["api.pey.mx CoDi", "Standard Webhooks", "SPEI bank→bank", "Salda holds $0"]),
    ]
    boxes.extend(l2)
    for b in l2:
        parts.append(b.markup)
    parts.append(link(l1[1], l2[0], "stack", obstacles=boxes))
    parts.append(link(l1[1], l2[1], "bus", obstacles=boxes))
    parts.append(link(l1[1], l2[2], "rail", obstacles=boxes))

    y3 = max(b.bottom for b in l2) + LAYER_GAP
    xs3 = place_row(y3, [w, w, w], canvas_pad)
    l3 = [
        Box(xs3[0], y3, w, "modules/settlements", ["SettlementUseCases", "optimizer · splitter", "sync HTTP only", "no NATS I/O"]),
        Box(xs3[1], y3, w, "modules/rooms", ["RoomUseCases · ClearingRoom", "sub ChargePaidEvent", "pub RoomUpdatedEvent", "WS fan-out"], strong=True),
        Box(xs3[2], y3, w, "modules/payments", ["CodiUseCases · webhooks", "PeyGatewayAdapter", "ledger + HMAC", "pub ChargePaidEvent"], strong=True),
    ]
    boxes.extend(l3)
    for b in l3:
        parts.append(b.markup)
    parts.append(link(l2[0], l3[0], "HTTP", obstacles=boxes))
    parts.append(link(l2[1], l3[1], "sub/pub", obstacles=boxes))
    parts.append(link(l2[1], l3[2], "publish", obstacles=boxes))
    parts.append(link(l2[2], l3[2], "gateway", obstacles=boxes))

    # Vertical event trunk under payments (avoids same-row sibling curves)
    ew = 300
    ex = l3[2].cx - ew // 2
    y4 = max(b.bottom for b in l3) + LAYER_GAP
    e1 = Box(ex, y4, ew, "ChargePaid · JetStream", [
        "salda.payments.paid",
        "durable salda-rooms-reconciler",
        "Nats-Msg-Id = charge_id",
    ], strong=True)
    boxes.append(e1)
    parts.append(e1.markup)
    parts.append(link(l3[2], e1, "publish", obstacles=boxes))

    y5 = e1.bottom + LAYER_GAP
    e2 = Box(ex, y5, ew, "rooms.on_charge_paid", [
        "leg PAID · progress_ratio",
        "then publish RoomUpdated",
        "reason LEG_PAID",
    ])
    boxes.append(e2)
    parts.append(e2.markup)
    parts.append(link(e1, e2, "JetStream", obstacles=boxes))

    y6 = e2.bottom + LAYER_GAP
    e3 = Box(ex, y6, ew, "RoomUpdated · Core → WS", [
        "salda.rooms.{room_id}",
        "wildcard salda.rooms.*",
        "WS subscribers / disconnect",
    ], strong=True)
    boxes.append(e3)
    parts.append(e3.markup)
    parts.append(link(e2, e3, "Core", obstacles=boxes))

    assert_no_overlap(boxes)
    canvas_w = max(b.x + b.w for b in boxes) + canvas_pad
    canvas_h = max(b.bottom for b in boxes) + 52
    parts.append(
        txt(
            40,
            canvas_h - 18,
            "E2E: pey webhook → ChargePaid (JetStream) → rooms → RoomUpdated (Core) → WS",
            size=11,
            fill=DIM,
            weight="400",
        )
    )
    (OUT / "internals.svg").write_text(
        svg(canvas_w, canvas_h, "\n".join(parts), "salda internal architecture tree", "Curved unified internals tree"),
        encoding="utf-8",
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in REMOVED:
        path = OUT / name
        if path.exists():
            path.unlink()
            print(f"removed {path}")
    LINK_STATS["straight"] = 0
    LINK_STATS["curved"] = 0
    write_context()
    write_hexagonal()
    write_codi()
    write_settlement()
    write_internals()
    print(f"wrote 5 tree diagrams → {OUT}")
    print(f"connectors: {LINK_STATS['straight']} straight, {LINK_STATS['curved']} curved")


if __name__ == "__main__":
    main()
