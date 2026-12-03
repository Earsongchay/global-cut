# 6. Edge cases, testing, roadmap, improvements

## Edge cases
| Case | Behaviour |
|---|---|
| Piece larger than all sheets | Listed as too-large, rest still solved |
| Stock exhausted | Listed as no-stock |
| Exact-fit piece | 0 waste, 0 cuts |
| Leftover ≤ kerf | Cut made, no free rect created |
| Zero/negative/NaN size or qty | Blocked by validation, Calculate disabled |
| Trim ≥ sheet size | Validation error |
| Square piece with rotation | Rotation not tried |
| Corrupt/foreign project file | Rejected with message |
| localStorage blocked | App works in memory |
| Calculation cancelled | Worker terminated |

## Testing
Unit (vitest, `lib/cut/solver.test.ts`, 9 tests passing): bounds, no overlap incl. kerf, quantity conservation, stock limits, trims, too-large, no-stock, rotation rules, determinism, cuts inside region, validation. Gates: `pnpm typecheck`, `pnpm lint`, `pnpm build`.
Not yet done: component tests and a browser run of the worker UI (see status in the handoff message).
Acceptance: any input yields a valid, cuttable layout; UI never blocks; data survives reload; no network requests.

## Roadmap
Done: spec, types/validation/metrics, solver + tests, worker + hook, input UI + persistence, result viewer, cut sequence, export. Next: browser/e2e checks, label printing, polish.

## Potential improvements
- Better search (beam search / column generation as in packing literature) or PackingSolver WASM behind `solve`.
- Offcut inventory reused as stock; stage limits (2/3-stage) like PackingSolver `number_of_stages`.
- Grain/material per piece, defects, multiple units, PDF export, IndexedDB for many saved projects, PWA offline.
