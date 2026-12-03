import { describe, expect, it } from "vitest"
import { solutionMetrics } from "./metrics"
import { solve } from "./solver"
import type { Piece, Project, Rect, Solution, StockSheet } from "./types"
import { validateProject } from "./validate"

const sheet = (w: number, h: number, qty = 10): StockSheet => ({
  id: `s${w}x${h}`,
  label: "Glass",
  width: w,
  height: h,
  qty,
  enabled: true,
  trim: { left: 0, right: 0, top: 0, bottom: 0 },
})
const piece = (id: string, w: number, h: number, qty = 1, rotatable = true): Piece => ({
  id,
  label: id,
  width: w,
  height: h,
  qty,
  enabled: true,
  rotatable,
})
const project = (stock: StockSheet[], pieces: Piece[], kerf = 3, allowRotation = true): Project => ({
  version: 1,
  stock,
  pieces,
  settings: { kerf, allowRotation },
})
const run = (p: Project) => solve(p, { maxIterations: 200, timeBudgetMs: 5000, seed: 7 })

const overlap = (a: Rect, b: Rect, gap: number) =>
  a.x < b.x + b.width + gap - 1e-9 &&
  b.x < a.x + a.width + gap - 1e-9 &&
  a.y < b.y + b.height + gap - 1e-9 &&
  b.y < a.y + a.height + gap - 1e-9

function checkValid(p: Project, sol: Solution) {
  for (const s of sol.sheets) {
    const stock = p.stock.find((x) => x.id === s.stockId)!
    for (const a of s.placements) {
      expect(a.x).toBeGreaterThanOrEqual(stock.trim.left - 1e-9)
      expect(a.y).toBeGreaterThanOrEqual(stock.trim.top - 1e-9)
      expect(a.x + a.width).toBeLessThanOrEqual(stock.width - stock.trim.right + 1e-9)
      expect(a.y + a.height).toBeLessThanOrEqual(stock.height - stock.trim.bottom + 1e-9)
    }
    for (let i = 0; i < s.placements.length; i++)
      for (let j = i + 1; j < s.placements.length; j++)
        expect(overlap(s.placements[i], s.placements[j], p.settings.kerf)).toBe(false)
  }
  const placed = sol.sheets.reduce((n, s) => n + s.placements.length, 0)
  const unplaced = sol.unplaced.reduce((n, u) => n + u.count, 0)
  expect(placed + unplaced).toBe(p.pieces.reduce((n, x) => n + x.qty, 0))
  const used: Record<string, number> = {}
  for (const s of sol.sheets) used[s.stockId] = (used[s.stockId] ?? 0) + 1
  for (const st of p.stock) expect(used[st.id] ?? 0).toBeLessThanOrEqual(st.qty)
}

describe("solve", () => {
  it("places an exact-fit piece with zero waste and no cuts", () => {
    const p = project([sheet(1000, 500)], [piece("a", 1000, 500)])
    const sol = run(p)
    const m = solutionMetrics(sol)
    expect(sol.sheets).toHaveLength(1)
    expect(m.wastePct).toBe(0)
    expect(m.cutCount).toBe(0)
  })

  it("never overlaps, respects kerf/bounds and conserves quantity", () => {
    const p = project(
      [sheet(2440, 1830)],
      [piece("a", 600, 400, 8), piece("b", 300, 300, 12), piece("c", 1200, 700, 3), piece("d", 250, 900, 4)]
    )
    const sol = run(p)
    checkValid(p, sol)
    expect(sol.unplaced).toHaveLength(0)
  })

  it("honours trims", () => {
    const st = { ...sheet(1000, 1000), trim: { left: 10, right: 10, top: 10, bottom: 10 } }
    const p = project([st], [piece("a", 400, 400, 4)])
    checkValid(p, run(p))
  })

  it("reports oversize pieces as too-large", () => {
    const p = project([sheet(1000, 1000)], [piece("big", 1500, 200, 2), piece("ok", 100, 100)])
    const sol = run(p)
    expect(sol.unplaced).toEqual([expect.objectContaining({ pieceId: "big", count: 2, reason: "too-large" })])
    expect(sol.sheets[0].placements).toHaveLength(1)
  })

  it("reports no-stock when sheets run out", () => {
    const p = project([sheet(500, 500, 1)], [piece("a", 400, 400, 3)])
    const sol = run(p)
    expect(sol.sheets).toHaveLength(1)
    expect(sol.unplaced[0]).toMatchObject({ count: 2, reason: "no-stock" })
  })

  it("only rotates when allowed", () => {
    const stock = [sheet(1000, 300)]
    const pieces = [piece("a", 300, 900)]
    expect(run(project(stock, pieces, 3, true)).unplaced).toHaveLength(0)
    expect(run(project(stock, pieces, 3, false)).unplaced).toHaveLength(1)
    expect(run(project(stock, [piece("a", 300, 900, 1, false)], 3, true)).unplaced).toHaveLength(1)
  })

  it("is deterministic for a given seed", () => {
    const p = project([sheet(2440, 1830)], [piece("a", 600, 400, 8), piece("b", 300, 300, 12)])
    expect(run(p)).toEqual(run(p))
  })

  it("emits guillotine cuts whose lines stay inside their region", () => {
    const p = project([sheet(2000, 1000)], [piece("a", 500, 400, 6), piece("b", 700, 300, 3)])
    for (const s of run(p).sheets)
      for (const c of s.cuts) {
        const span = c.direction === "h" ? c.region.height : c.region.width
        expect(c.offset).toBeGreaterThan(0)
        expect(c.offset).toBeLessThan(span)
      }
  })
})

describe("validateProject", () => {
  it("flags bad input", () => {
    const p = project([sheet(0, 100)], [piece("a", 10, 10, 0)])
    expect(validateProject(p).length).toBeGreaterThanOrEqual(2)
    expect(validateProject(project([sheet(100, 100)], [piece("a", 10, 10)]))).toHaveLength(0)
  })
})

describe("groups", () => {
  const withGroup = (qty: number): Project => ({
    ...project([sheet(2000, 1000)], [{ ...piece("side", 500, 300, 2), groupId: "g1" }, piece("loose", 100, 100)]),
    groups: [{ id: "g1", name: "Tank", qty, enabled: true }],
  })

  it("multiplies grouped panels by the group quantity", () => {
    const sol = solve(withGroup(5), { maxIterations: 1 })
    expect(sol.unplaced).toEqual([])
    const placed = sol.sheets.flatMap((s) => s.placements)
    expect(placed).toHaveLength(5 * 2 + 1)
    expect(placed.map((p) => p.label)).toContain("Tank #5 · side")
  })

  it("ignores disabled groups and rejects bad quantities", () => {
    const p = withGroup(3)
    p.groups![0].enabled = false
    expect(solve(p, { maxIterations: 1 }).sheets.flatMap((s) => s.placements)).toHaveLength(1)
    expect(validateProject(withGroup(0)).map((i) => i.message)).toContain("vGroupQty")
  })
})
