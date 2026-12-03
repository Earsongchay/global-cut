import type {
  Cut,
  Piece,
  Placement,
  Project,
  Rect,
  SheetResult,
  Solution,
  SolveOptions,
  StockSheet,
  Unplaced,
} from "./types"

/**
 * Guillotine 2D bin packer.
 *
 * Every placement splits a free rectangle with at most two edge-to-edge cuts,
 * so any result is a valid guillotine pattern. A set of constructive
 * heuristics (sort order x fit rule x split rule) is tried first, then random
 * perturbations of the item order until the time / iteration budget is used.
 */

type Item = { piece: Piece; copy: number; width: number; height: number }

type Strategy = { sort: number; fit: number; split: number }

type OpenSheet = {
  stockIndex: number
  free: Rect[]
  placements: Placement[]
  cuts: Cut[]
}

const SORTS = 5
const FITS = 4
const SPLITS = 6

const EPS = 1e-6

export function solve(input: Project, options: SolveOptions = {}): Solution {
  // Rows switched off in the UI are ignored.
  const project: Project = {
    ...input,
    stock: input.stock.filter((s) => s.enabled !== false),
    pieces: input.pieces.filter((p) => p.enabled !== false),
  }
  const { timeBudgetMs = 1500, maxIterations = Infinity, seed = 1 } = options
  const kerf = Math.max(0, project.settings.kerf)
  const rotateAll = project.settings.allowRotation

  const usable = project.stock.map((s) => usableRect(s))

  // Expand quantities and separate pieces that can never be placed.
  const items: Item[] = []
  const unplaced = new Map<string, Unplaced>()
  const addUnplaced = (p: Piece, reason: Unplaced["reason"], count = 1) => {
    const key = `${p.id}:${reason}`
    const cur = unplaced.get(key)
    if (cur) cur.count += count
    else
      unplaced.set(key, {
        pieceId: p.id,
        label: p.label,
        width: p.width,
        height: p.height,
        count,
        reason,
      })
  }
  for (const piece of project.pieces) {
    const canRotate = rotateAll && piece.rotatable
    const fitsAny = usable.some((u) => fits(piece.width, piece.height, u, canRotate))
    if (!fitsAny) {
      addUnplaced(piece, "too-large", piece.qty)
      continue
    }
    for (let copy = 1; copy <= piece.qty; copy++)
      items.push({ piece, copy, width: piece.width, height: piece.height })
  }

  const rng = mulberry32(seed)
  const start = Date.now()
  let best: { sheets: OpenSheet[]; leftover: Item[] } | null = null
  let bestScore = Infinity

  const tryPack = (order: Item[], strategy: Strategy) => {
    const result = pack(order, strategy, project.stock, usable, kerf, rotateAll)
    const score = scoreOf(result.sheets, project.stock)
    // Placing more pieces always beats using fewer sheets.
    const total = score + result.leftover.length * 1e15
    if (total < bestScore) {
      bestScore = total
      best = result
    }
  }

  const combos: Strategy[] = []
  for (let sort = 0; sort < SORTS; sort++)
    for (let fit = 0; fit < FITS; fit++)
      for (let split = 0; split < SPLITS; split++) combos.push({ sort, fit, split })

  let iteration = 0
  const budgetLeft = () => iteration < maxIterations && Date.now() - start < timeBudgetMs
  const report = () =>
    options.onProgress?.(
      Math.min(
        1,
        Math.max(
          Number.isFinite(maxIterations) ? iteration / maxIterations : 0,
          (Date.now() - start) / timeBudgetMs
        )
      )
    )

  if (items.length > 0) {
    for (const strategy of combos) {
      if (!budgetLeft()) break
      tryPack(sortItems(items, strategy.sort), strategy)
      iteration++
    }
    while (budgetLeft()) {
      const strategy = combos[Math.floor(rng() * combos.length)]
      tryPack(perturb(sortItems(items, strategy.sort), rng), strategy)
      iteration++
      if (iteration % 25 === 0) report()
    }
  }
  report()

  const found = best as { sheets: OpenSheet[]; leftover: Item[] } | null
  const sheets: SheetResult[] = (found?.sheets ?? []).map((s) =>
    toSheetResult(s, project.stock[s.stockIndex])
  )
  for (const item of found?.leftover ?? []) addUnplaced(item.piece, "no-stock")
  return { sheets, unplaced: [...unplaced.values()] }
}

function usableRect(s: StockSheet): Rect {
  return {
    x: s.trim.left,
    y: s.trim.top,
    width: s.width - s.trim.left - s.trim.right,
    height: s.height - s.trim.top - s.trim.bottom,
  }
}

function fits(w: number, h: number, r: Rect, canRotate: boolean) {
  return (
    (w <= r.width + EPS && h <= r.height + EPS) ||
    (canRotate && h <= r.width + EPS && w <= r.height + EPS)
  )
}

function sortItems(items: Item[], mode: number): Item[] {
  const key = (i: Item): number => {
    switch (mode) {
      case 0:
        return i.width * i.height
      case 1:
        return Math.max(i.width, i.height)
      case 2:
        return i.width
      case 3:
        return i.height
      default:
        return i.width + i.height
    }
  }
  return [...items].sort((a, b) => key(b) - key(a))
}

function perturb(order: Item[], rng: () => number): Item[] {
  const out = [...order]
  const swaps = 1 + Math.floor(rng() * Math.max(1, Math.min(6, out.length / 4)))
  for (let n = 0; n < swaps && out.length > 1; n++) {
    const a = Math.floor(rng() * out.length)
    const b = Math.floor(rng() * out.length)
    ;[out[a], out[b]] = [out[b], out[a]]
  }
  return out
}

function scoreOf(sheets: OpenSheet[], stock: StockSheet[]): number {
  let area = 0
  let cuts = 0
  for (const s of sheets) {
    area += stock[s.stockIndex].width * stock[s.stockIndex].height
    cuts += s.cuts.length
  }
  return area + cuts * 1e-3
}

function pack(
  order: Item[],
  strategy: Strategy,
  stock: StockSheet[],
  usable: Rect[],
  kerf: number,
  rotateAll: boolean
): { sheets: OpenSheet[]; leftover: Item[] } {
  const sheets: OpenSheet[] = []
  const left = stock.map((s) => s.qty)
  const leftover: Item[] = []

  for (const item of order) {
    const canRotate = rotateAll && item.piece.rotatable && item.width !== item.height
    let spot = findSpot(sheets, item, canRotate, strategy.fit)

    if (!spot) {
      let pick = -1
      for (let i = 0; i < stock.length; i++) {
        if (left[i] <= 0 || !fits(item.width, item.height, usable[i], canRotate)) continue
        if (pick < 0 || stock[i].width * stock[i].height < stock[pick].width * stock[pick].height)
          pick = i
      }
      if (pick < 0) {
        leftover.push(item)
        continue
      }
      left[pick]--
      sheets.push({ stockIndex: pick, free: [{ ...usable[pick] }], placements: [], cuts: [] })
      spot = findSpot([sheets[sheets.length - 1]], item, canRotate, strategy.fit)
      if (!spot) {
        leftover.push(item)
        continue
      }
      spot.sheet = sheets[sheets.length - 1]
    }
    place(spot.sheet, spot.freeIndex, item, spot.rotated, kerf, strategy.split)
  }
  return { sheets, leftover }
}

type Spot = { sheet: OpenSheet; freeIndex: number; rotated: boolean }

function findSpot(
  sheets: OpenSheet[],
  item: Item,
  canRotate: boolean,
  fitRule: number
): Spot | null {
  let bestSpot: Spot | null = null
  let bestPrimary = Infinity
  let bestSecondary = Infinity
  for (const sheet of sheets) {
    for (let fi = 0; fi < sheet.free.length; fi++) {
      const f = sheet.free[fi]
      for (const rotated of canRotate ? [false, true] : [false]) {
        const w = rotated ? item.height : item.width
        const h = rotated ? item.width : item.height
        if (w > f.width + EPS || h > f.height + EPS) continue
        const dw = f.width - w
        const dh = f.height - h
        let primary: number
        switch (fitRule) {
          case 0: // best area fit
            primary = f.width * f.height
            break
          case 1: // best short side fit
            primary = Math.min(dw, dh)
            break
          case 2: // best long side fit
            primary = Math.max(dw, dh)
            break
          default: // worst area fit
            primary = -(f.width * f.height)
        }
        const secondary = Math.min(dw, dh)
        if (primary < bestPrimary || (primary === bestPrimary && secondary < bestSecondary)) {
          bestPrimary = primary
          bestSecondary = secondary
          bestSpot = { sheet, freeIndex: fi, rotated }
        }
      }
    }
  }
  return bestSpot
}

function place(
  sheet: OpenSheet,
  freeIndex: number,
  item: Item,
  rotated: boolean,
  kerf: number,
  splitRule: number
) {
  const f = sheet.free[freeIndex]
  const w = rotated ? item.height : item.width
  const h = rotated ? item.width : item.height
  const dw = f.width - w
  const dh = f.height - h

  sheet.free.splice(freeIndex, 1)
  sheet.placements.push({
    x: f.x,
    y: f.y,
    width: w,
    height: h,
    pieceId: item.piece.id,
    label: item.piece.label,
    copy: item.copy,
    rotated,
  })

  const rightW = Math.max(0, dw - kerf)
  const belowH = Math.max(0, dh - kerf)
  // "horizontal" = first cut runs across the full width of the free rectangle.
  let horizontal: boolean
  switch (splitRule) {
    case 0: // shorter leftover axis
      horizontal = dw <= dh
      break
    case 1: // longer leftover axis
      horizontal = dw > dh
      break
    case 2: // shorter side of free rect
      horizontal = f.width <= f.height
      break
    case 3: // longer side of free rect
      horizontal = f.width > f.height
      break
    case 4: {
      // maximise the larger remaining rectangle
      const hMax = Math.max(rightW * h, f.width * belowH)
      const vMax = Math.max(rightW * f.height, w * belowH)
      horizontal = hMax >= vMax
      break
    }
    default:
      horizontal = false
  }

  const strip: Rect = { x: f.x, y: f.y, width: f.width, height: f.height }
  const pushFree = (r: Rect) => {
    if (r.width > EPS && r.height > EPS) sheet.free.push(r)
  }

  if (horizontal) {
    if (dh > EPS) {
      sheet.cuts.push({ direction: "h", region: { ...f }, offset: h, length: f.width })
      strip.height = h
      pushFree({ x: f.x, y: f.y + h + kerf, width: f.width, height: belowH })
    }
    if (dw > EPS) {
      sheet.cuts.push({ direction: "v", region: { ...strip }, offset: w, length: strip.height })
      pushFree({ x: f.x + w + kerf, y: f.y, width: rightW, height: strip.height })
    }
  } else {
    if (dw > EPS) {
      sheet.cuts.push({ direction: "v", region: { ...f }, offset: w, length: f.height })
      strip.width = w
      pushFree({ x: f.x + w + kerf, y: f.y, width: rightW, height: f.height })
    }
    if (dh > EPS) {
      sheet.cuts.push({ direction: "h", region: { ...strip }, offset: h, length: strip.width })
      pushFree({ x: f.x, y: f.y + h + kerf, width: strip.width, height: belowH })
    }
  }
}

function toSheetResult(s: OpenSheet, stock: StockSheet): SheetResult {
  return {
    stockId: stock.id,
    label: stock.label,
    width: stock.width,
    height: stock.height,
    trim: stock.trim,
    placements: s.placements,
    cuts: s.cuts,
    offcuts: s.free,
  }
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
