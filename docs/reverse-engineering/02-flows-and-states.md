# 2. User flow and state machine

## User flow
```mermaid
flowchart TD
  A[Open app] --> B{Saved project in localStorage?}
  B -- yes --> C[Load it]
  B -- no --> D[Default sample]
  C --> E[Edit stock, pieces, options]
  D --> E
  E --> F{Valid?}
  F -- no --> G[Show errors, Calculate disabled]
  G --> E
  F -- yes --> H[Calculate]
  H --> I[Worker solves, progress shown]
  I --> J[Result: stats, sheets, no-fit, cut sequence]
  J --> K[Export CSV / SVG / Print / Save file]
  J --> E
```

## Result state machine (inferred from CLO "out of date / Calculate" keys [I, medium])
```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Calculating: Calculate (valid input)
  Calculating --> Result: worker result
  Calculating --> Draft: Cancel
  Calculating --> Error: worker error
  Error --> Calculating: Calculate
  Result --> Stale: any input edit
  Stale --> Calculating: Calculate
  Result --> Calculating: Calculate
```
Implementation: `hooks/use-optimizer.ts` compares a JSON snapshot of the project against the snapshot used for the shown result.
