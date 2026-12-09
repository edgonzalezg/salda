# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: Hackatón México (pey) jury. They must understand Salda in seconds and operate the CoDi console at `/app`. Secondary: friends, roommates and small Mexican suppliers who split or net balances and collect without TPV fees.

## Product Purpose

Salda splits, nets and collects balances in Mexico over CoDi via pey with no terminal fee and no fund custody. Success: the jury opens `/app`, issues a live CoDi charge, sees webhook confirmation, and trusts the pey integration.

## Positioning

Salda decides who pays whom, then fires only the residual CoDi messages that matter—QR, Push or Link—straight to the beneficiary account. It is not a wallet and does not hold funds.

## Operating Context

Hackatón México 2026 (rules §10). Delivery needs productive pey/CoDi, public demo at https://salda.edggdev.cloud, ≤3 min video of a full live CoDi charge, source repo, ≤1000-word test instructions and prior-component declaration. Portal package: `docs/SUBMISSION.md`.

## Capabilities and Constraints

- Live console at `/app`: Cobros (rooms), Dividir (settlements/split), Canales (QR · Push · Link), Resultados (webhook timeline).
- Dual-panel console shell with subtle ink smoke backdrop, module-aware site tour, and Salda Obsidian Ember UI.
- API hexagonal modules: payments (pey + signed webhooks), rooms (shareable clearing rooms), settlements (optimize/split).
- Live-only CoDi: no local payment simulation. API errors surface in the UI when pey is misconfigured.
- UI Spanish; code English.

## Brand Commitments

- Name: **Salda**.
- Visual world: Obsidian Ember—restrained surfaces, subtle smoke field, 12px control radius, real CoDi/Banxico/SPEI/pey marks.
- Rejected: AI-slab cards, status badge clutter, nested iframe shells, exposed API paths in UI.

## Architecture diagrams

Five engineer-authored SVGs in `docs/diagrams/` (also `/speech` and README): `context.svg`, `internals.svg` (unified actors/stack/modules/NATS/pey), `hexagonal.svg`, `codi-flow.svg`, `settlement-flow.svg`. Script: `scripts/generate_architecture_diagrams.py`. No separate NATS or error diagrams; removed UI-ish `room-flow` and demo-named `netting-flow`.

## Evidence on Hand

Synthetic settlement scenarios for demos, plus pey-backed live charge creation when `PEY_API_KEY` and portal CoDi enablement are present. Do not invent customers or metrics.

## Product Principles

- Show the mechanism: netting → residual → CoDi → webhook → room progress.
- Honest live-only integration: if pey fails, show the failure.
- One primary action per view; dual panel for work vs result.

## Accessibility & Inclusion

Readable on small widths, keyboard usable, reduced-motion respected in GSAP/Three/scroll choreography.
