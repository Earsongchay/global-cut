# 4. Data model

```mermaid
erDiagram
  PROJECT ||--|{ STOCK_SHEET : has
  PROJECT ||--|{ PIECE : has
  PROJECT ||--|| SETTINGS : has
  SOLUTION ||--o{ SHEET_RESULT : has
  SOLUTION ||--o{ UNPLACED : has
  SHEET_RESULT ||--o{ PLACEMENT : has
  SHEET_RESULT ||--o{ CUT : has
  SHEET_RESULT ||--o{ OFFCUT : has
  STOCK_SHEET ||--o{ SHEET_RESULT : "instantiated as"
  PIECE ||--o{ PLACEMENT : "copy of"
```
Types are in `lib/cut/types.ts`. Project is persisted as JSON under key `global-cut:project:v1` (`version: 1`). Solutions are not persisted (recomputed on demand).

PackingSolver comparison [V]: its bin/item types map to STOCK_SHEET/PIECE (`copies`, trims, `oriented` = not `rotatable`); its certificate is a node tree (`TYPE -1` waste), whereas this app stores flat placements plus an ordered cut list.
