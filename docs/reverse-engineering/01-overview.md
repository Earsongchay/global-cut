# 1. System overview, features, requirements, rules

Evidence tags: **[O]** observed, **[V]** verified in docs, **[I]** inferred (with confidence), **[A]** assumption.

## Sources and limits
- cutlistoptimizer.com (CLO): only the page template was read. Visible text is translation keys, so wording is inferred. The JS bundle was **not** inspected, so the algorithm is unknown.
- fontanf/packingsolver: README and rectangleguillotine docs read. MIT, C++, algorithm names not documented in what was read.
- No CLO code is copied. The app here is an independent design.

## Purpose
Given stock sheets and a list of rectangular pieces, produce cutting layouts that use the fewest sheets with least waste, using only edge-to-edge (guillotine) cuts, plus a cut sequence. [O]

## Actors
| Actor | Responsibility |
|---|---|
| User (single, anonymous) | Enters stock, pieces, settings; calculates; reads/export results |
| Browser | Runs UI, solver (Web Worker), stores data (localStorage) |
No server, no accounts, no usage limits (requirement for this build; CLO has accounts and paid tiers [O]).

## Features
| Feature | CLO | This app |
|---|---|---|
| Stock list (size, qty) | [O] | yes, plus per-sheet edge trim |
| Piece list (size, qty, label, row actions duplicate/swap/remove) | [O] | yes |
| Per-piece rotation (grain) | [O] | yes (`rotatable` + global switch) |
| Cut thickness (kerf) | [O] | yes |
| Material/edge banding/labels | [O] | out of scope (glass) |
| Result stats, per-sheet pager, diagram | [O] | yes |
| No-fit list | [O] | yes (too-large vs no-stock) |
| Cut sequence + step-through | [O] | yes |
| Stale-result indicator | [O] | yes |
| Save/load project | [O] | JSON file + automatic localStorage |
| Export | [O] | CSV, SVG per sheet, print |
| Accounts/payments | [O] | removed |

## Business requirements
1. Work offline-capable, no login, no limits on rows/pieces/calculations.
2. All data stays on the device.
3. Results must be physically cuttable: every cut spans the full width/length of the piece it divides.
4. Kerf consumed by each cut is accounted for.

## Business rules
- R1 Piece placed only inside the sheet's usable area (sheet minus trim).
- R2 Two pieces on a sheet are separated by at least one kerf.
- R3 A piece rotates 90° only if global rotation is on and the piece allows it.
- R4 Quantities expand to individual copies; placed + unplaced = requested.
- R5 A piece larger than every usable sheet is `too-large`; one that fits but has no sheet left is `no-stock`.
- R6 Never use more copies of a sheet than its quantity.
- R7 Objective order: place all pieces, then minimise stock area used, then number of cuts.
- R8 Offcuts with both sides ≥ 100 mm count as reusable.
