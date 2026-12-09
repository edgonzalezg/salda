# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: the Hackatón México (pey) jury. They must understand Salda in seconds and operate the CoDi console at `/app`. Secondary: friends, roommates and small Mexican suppliers who need to split or net balances and collect without TPV fees.

## Product Purpose

Salda splits, nets and collects balances in Mexico over CoDi via pey with no terminal fee and no fund custody. Success: the jury opens `/app`, issues a CoDi charge, sees confirmation, and trusts the pey integration.

## Positioning

Salda is the layer that decides who pays whom, then fires only the residual CoDi messages that matter—QR, Push or Link—straight to the beneficiary account.

## Operating Context

Hackatón México 2026 (deadline 15 Dec 2026). Delivery needs a working pey integration, public demo, ≤3 min video of a full CoDi charge flow, source repo, test instructions and prior-component declaration. Optional pitch deck included.

## Capabilities and Constraints

- Live console at `/app`: rooms, settlements/split, direct channels, results feed.
- API hexagonal modules: payments (pey + webhooks), rooms (realtime), settlements (optimize/split).
- Simulation fallback keeps the pitch operable when portal CoDi is not enabled; never claim custody or fake live when simulating.
- UI Spanish; code English.

## Brand Commitments

- Name: **Salda** (not Destraba).
- Visual world: Obsidian Ember—glass, smoke ink-field, restrained controls, real CoDi/Banxico/SPEI/pey marks.
- Rejected: flat X/Twitter chrome, emoji clutter, exposed API paths in UI, purple-ring/floating-receipt aesthetics.

## Evidence on Hand

Synthetic scenarios, operable simulation path, and pey-backed charge creation when credentials + CoDi portal enablement are present. Do not invent customers or metrics.

## Product Principles

- Show the mechanism: netting → residual → CoDi → webhook → room progress.
- Honest about live vs simulation.
- One composition, few buttons, product-first console.

## Accessibility & Inclusion

Readable on small widths, keyboard usable, reduced-motion respected in GSAP/Three/scroll choreography.
