# 5. Interfaces and algorithm

## No server API
CLO's server endpoints (accounts, subscriptions) were not inspected and are out of scope. Interfaces here:

**Worker protocol** (`lib/cut/types.ts`)
- Request: `{ project: Project, options: { timeBudgetMs?, maxIterations?, seed? } }`
- Responses: `{type:"progress", fraction}` · `{type:"result", solution}` · `{type:"error", message}`

**Project file**: the `Project` JSON, `version: 1`.
**CSV**: `sheet,stock,piece,copy,x,y,width,height,rotated`.

## Hypotheses about CLO's algorithm [I, low-medium; untested]
H1 guillotine constructive heuristic with randomised restarts; H2 exhaustive/DP for small inputs. Experiments: time to result vs piece count; same input twice (determinism); input where optimal layout is known; check whether results are always guillotine. Not run: CLO's bundle was not read, and running experiments against the live site was out of scope for this pass.

## Algorithm used here
```
expand pieces to copies; drop pieces that fit no sheet (too-large)
for each combo of sort(5) x fit rule(4) x split rule(6):  # 120 deterministic runs
    pack(sort(items), combo)
until time/iteration budget:
    pack(perturb(sort(items)), random combo)               # swap a few items
keep best by: unplaced count, then stock area used, then cuts

pack(order):
  for item in order:
    spot = best free rect over open sheets and (rotated?) by fit rule
    if none: open smallest unused sheet that fits; else item -> unplaced(no-stock)
    place item at the free rect's top-left
    split: choose horizontal-first or vertical-first by split rule
       cut1 across full free rect, cut2 across the resulting strip
       new free rects = remainder after each cut, minus kerf
```
Fit rules: best area, best short side, best long side, worst area. Split rules: shorter/longer leftover axis, shorter/longer free-rect side, max remaining area, always vertical. Complexity per pack: O(n · F) with F free rects. Deterministic for a fixed seed and iteration cap (tested).
Limitation: greedy, so not optimal; no cross-sheet leftover reuse planning.
