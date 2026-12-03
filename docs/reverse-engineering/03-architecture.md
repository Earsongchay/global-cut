# 3. Architecture and sequences

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI: tables, viewer] --> H[useOptimizer hook]
    H <-->|postMessage| W[Web Worker: solver.ts]
    UI <--> S[(localStorage v1)]
    UI --> X[Export: CSV / SVG / print / JSON]
  end
```
No network calls. Why: privacy, zero cost, no limits. The solver is in a worker so the UI stays responsive during the time-boxed search.

## Calculate
```mermaid
sequenceDiagram
  User->>UI: click Calculate
  UI->>Hook: calculate()
  Hook->>Worker: {project, options}
  loop until budget used
    Worker->>Worker: pack(order, strategy)
    Worker-->>Hook: progress
  end
  Worker-->>Hook: result(solution)
  Hook-->>UI: solution, stale=false
```

## Save / load
```mermaid
sequenceDiagram
  UI->>localStorage: setItem on every change (try/catch)
  UI->>localStorage: getItem on start
  User->>UI: Save file
  UI->>Browser: download project.json
  User->>UI: Load file
  UI->>UI: parseProject (version check) -> state
```

## Why not PackingSolver WASM
Best quality, but WASM build steps were undocumented in what was read and it adds weight. The solver sits behind `solve(project, options)`, so a WASM engine can replace it later.
