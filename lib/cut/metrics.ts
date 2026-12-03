import type { Cut, SheetResult, Solution } from "./types"

export type SheetMetrics = {
  stockArea: number
  pieceArea: number
  wasteArea: number
  wastePct: number
  cutCount: number
  cutLength: number
  offcutCount: number
}

export type SolutionMetrics = SheetMetrics & { sheetsUsed: number }

/** Offcuts with both sides at least this long (mm) count as reusable. */
export const MIN_OFFCUT = 100

export function sheetMetrics(sheet: SheetResult): SheetMetrics {
  const stockArea = sheet.width * sheet.height
  const pieceArea = sheet.placements.reduce((a, p) => a + p.width * p.height, 0)
  const wasteArea = stockArea - pieceArea
  return {
    stockArea,
    pieceArea,
    wasteArea,
    wastePct: stockArea > 0 ? (wasteArea / stockArea) * 100 : 0,
    cutCount: sheet.cuts.length,
    cutLength: sheet.cuts.reduce((a, c) => a + c.length, 0),
    offcutCount: sheet.offcuts.filter(
      (o) => o.width >= MIN_OFFCUT && o.height >= MIN_OFFCUT
    ).length,
  }
}

export function solutionMetrics(solution: Solution): SolutionMetrics {
  const total: SolutionMetrics = {
    sheetsUsed: solution.sheets.length,
    stockArea: 0,
    pieceArea: 0,
    wasteArea: 0,
    wastePct: 0,
    cutCount: 0,
    cutLength: 0,
    offcutCount: 0,
  }
  for (const sheet of solution.sheets) {
    const m = sheetMetrics(sheet)
    total.stockArea += m.stockArea
    total.pieceArea += m.pieceArea
    total.wasteArea += m.wasteArea
    total.cutCount += m.cutCount
    total.cutLength += m.cutLength
    total.offcutCount += m.offcutCount
  }
  total.wastePct = total.stockArea > 0 ? (total.wasteArea / total.stockArea) * 100 : 0
  return total
}

export function describeCut(cut: Cut, index: number): string {
  const axis = cut.direction === "h" ? "Horizontal" : "Vertical"
  const from = cut.direction === "h" ? "top" : "left"
  const base = cut.direction === "h" ? cut.region.y : cut.region.x
  return `${index + 1}. ${axis} cut at ${fmt(cut.offset)} mm from ${from} of the ${fmt(
    cut.region.width
  )} × ${fmt(cut.region.height)} piece (line at ${fmt(base + cut.offset)} mm, length ${fmt(
    cut.length
  )} mm)`
}

export const fmt = (n: number) => String(Math.round(n * 100) / 100)
