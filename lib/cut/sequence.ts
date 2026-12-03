import { fmt as defaultFmt } from "./metrics"
import type { Rect, SheetResult } from "./types"

export type CutRow = {
  index: number
  panel: string
  cut: string
  results: string[]
}

const EPS = 1e-6
const same = (a: Rect, b: Rect) =>
  Math.abs(a.x - b.x) < EPS &&
  Math.abs(a.y - b.y) < EPS &&
  Math.abs(a.width - b.width) < EPS &&
  Math.abs(a.height - b.height) < EPS

/** Ordered cut table for one sheet: which panel is cut, where, and what each side becomes. */
export function cutRows(sheet: SheetResult, kerf: number, surplusLabel = "surplus", fmt: (mm: number) => string = defaultFmt, unit = ""): CutRow[] {
  const u = unit ? ` ${unit}` : ""
  return sheet.cuts.map((c, index) => {
    const r = c.region
    const parts: Rect[] =
      c.direction === "h"
        ? [
            { ...r, height: c.offset },
            { x: r.x, y: r.y + c.offset + kerf, width: r.width, height: r.height - c.offset - kerf },
          ]
        : [
            { ...r, width: c.offset },
            { x: r.x + c.offset + kerf, y: r.y, width: r.width - c.offset - kerf, height: r.height },
          ]
    const results = parts.map((part) => {
      const size = `${fmt(part.width)}×${fmt(part.height)}${u}`
      if (sheet.placements.some((p) => same(p, part))) return size
      if (sheet.offcuts.some((o) => same(o, part))) return `${surplusLabel} ${size}`
      return "-"
    })
    return {
      index,
      panel: `${fmt(r.width)}×${fmt(r.height)}${u}`,
      cut: `${c.direction === "h" ? "y" : "x"}=${fmt(c.offset)}${u}`,
      results,
    }
  })
}
