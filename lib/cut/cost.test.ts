import { describe, expect, it } from "vitest"
import { estimateCost } from "./cost"
import { solve } from "./solver"
import type { Project } from "./types"
import { areaFromMm2, fmtLen, fromMm, toMm } from "./units"

const project = (over: Partial<Project> = {}): Project => ({
  version: 1,
  stock: [
    { id: "s1", label: "Glass", width: 1000, height: 1000, qty: 5, enabled: true, trim: { left: 0, right: 0, top: 0, bottom: 0 }, price: 50 },
  ],
  pieces: [{ id: "p1", label: "A", width: 1000, height: 400, qty: 4, enabled: true, rotatable: true }],
  settings: { kerf: 0, allowRotation: false },
  ...over,
})
const run = (p: Project) => solve(p, { maxIterations: 100, timeBudgetMs: 2000, seed: 1 })

describe("units", () => {
  it("round-trips through mm without float noise", () => {
    expect(fromMm(toMm(1.1, "in"), "in")).toBe(1.1)
    expect(fromMm(toMm(2.5, "cm"), "cm")).toBe(2.5)
    expect(fromMm(toMm(600, "mm"), "mm")).toBe(600)
  })
  it("formats labels per unit", () => {
    expect(fmtLen(2440, "mm")).toBe("2440")
    expect(fmtLen(2440, "cm")).toBe("244")
    expect(fmtLen(25.4, "in")).toBe("1")
    expect(fmtLen(2440, "m")).toBe("2.44")
    expect(fromMm(toMm(0.00325, "m"), "m")).toBe(0.00325)
  })
  it("converts areas", () => {
    expect(areaFromMm2(1_000_000, "cm")).toBe(10_000)
  })
})

describe("estimateCost", () => {
  it("prices sheets used, cutting and markup", () => {
    const p = project({ pricing: { currency: "$", cutRate: 2, markupPct: 10 } })
    const sol = run(p)
    const c = estimateCost(sol, p)
    expect(sol.sheets.length).toBe(2)
    expect(c.material).toBe(100)
    expect(c.lines).toEqual([expect.objectContaining({ count: 2, unitPrice: 50, amount: 100 })])
    const cutM = sol.sheets.reduce((a, s) => a + s.cuts.reduce((b, k) => b + k.length, 0), 0) / 1000
    expect(c.cutting).toBeCloseTo(cutM * 2)
    expect(c.total).toBeCloseTo((100 + c.cutting) * 1.1)
    expect(c.panelCount).toBe(4)
    expect(c.perPanel).toBeCloseTo(c.total / 4)
  })
  it("is not priced when nothing has a price", () => {
    const p = project()
    p.stock[0].price = undefined
    expect(estimateCost(run(p), p).priced).toBe(false)
  })
  it("ignores negative or NaN prices", () => {
    const p = project({ pricing: { currency: "$", cutRate: NaN, markupPct: -5 } })
    p.stock[0].price = -10
    const c = estimateCost(run(p), p)
    expect(c.total).toBe(0)
  })
})
