export type Trim = {
  left: number
  right: number
  top: number
  bottom: number
}

export type StockSheet = {
  id: string
  label: string
  width: number
  height: number
  qty: number
  enabled: boolean
  trim: Trim
  /** Cost of one sheet; only used for the cost estimate. */
  price?: number
}

export type Piece = {
  id: string
  label: string
  width: number
  height: number
  qty: number
  enabled: boolean
  rotatable: boolean
  /** Group this panel belongs to; ungrouped when missing. */
  groupId?: string
}

/** A named set of panels built `qty` times, e.g. "Fish tank" × 5. */
export type Group = {
  id: string
  name: string
  qty: number
  enabled: boolean
}

export type Settings = {
  /** Saw blade / cutting wheel thickness in mm. */
  kerf: number
  /** Global switch; a piece also needs `rotatable` to be turned 90°. */
  allowRotation: boolean
}

export type Pricing = {
  /** Symbol or code shown before amounts, e.g. "$". */
  currency: string
  /** Cost per metre of cut line. */
  cutRate: number
  /** Percentage added on top of material + cutting. */
  markupPct: number
}

export type Project = {
  version: 1
  stock: StockSheet[]
  pieces: Piece[]
  groups?: Group[]
  settings: Settings
  pricing?: Pricing
}

export type Rect = { x: number; y: number; width: number; height: number }

export type Placement = Rect & {
  pieceId: string
  label: string
  /** 1-based copy number of the piece */
  copy: number
  rotated: boolean
}

/** One straight edge-to-edge cut through `region`. */
export type Cut = {
  /** "h" cuts parallel to the width (splits the height), "v" splits the width. */
  direction: "h" | "v"
  region: Rect
  /** Distance from the region's top/left edge to the start of the kerf. */
  offset: number
  /** Length of the cut line. */
  length: number
}

export type SheetResult = {
  stockId: string
  label: string
  width: number
  height: number
  trim: Trim
  placements: Placement[]
  cuts: Cut[]
  offcuts: Rect[]
}

export type Unplaced = {
  pieceId: string
  label: string
  width: number
  height: number
  count: number
  reason: "too-large" | "no-stock"
}

export type Solution = {
  sheets: SheetResult[]
  unplaced: Unplaced[]
}

export type SolveOptions = {
  timeBudgetMs?: number
  maxIterations?: number
  seed?: number
  onProgress?: (fraction: number) => void
}

export type WorkerRequest = {
  project: Project
  options: Pick<SolveOptions, "timeBudgetMs" | "maxIterations" | "seed">
}

export type WorkerResponse =
  | { type: "progress"; fraction: number }
  | { type: "result"; solution: Solution }
  | { type: "error"; message: string }
