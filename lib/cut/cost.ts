import { sheetMetrics } from "./metrics"
import type { Pricing, Project, Solution } from "./types"

export const defaultPricing: Pricing = { currency: "$", cutRate: 0, markupPct: 0 }

export type CostLine = {
  stockId: string
  width: number
  height: number
  count: number
  unitPrice: number
  amount: number
}

export type CostEstimate = {
  /** True once there is at least one price to work with. */
  priced: boolean
  lines: CostLine[]
  material: number
  /** Share of the material cost that ends up as offcuts (informational, already inside `material`). */
  waste: number
  cutting: number
  markup: number
  total: number
  panelCount: number
  perPanel: number
}

const nonNeg = (n: number | undefined) => (n !== undefined && Number.isFinite(n) && n > 0 ? n : 0)

export function estimateCost(solution: Solution, project: Project): CostEstimate {
  const pricing = { ...defaultPricing, ...project.pricing }
  const priceOf = new Map(project.stock.map((s) => [s.id, nonNeg(s.price)]))

  const lines = new Map<string, CostLine>()
  let material = 0
  let waste = 0
  let cutLength = 0
  let panelCount = 0
  for (const sheet of solution.sheets) {
    const price = priceOf.get(sheet.stockId) ?? 0
    const m = sheetMetrics(sheet)
    material += price
    waste += price * (m.wastePct / 100)
    cutLength += m.cutLength
    panelCount += sheet.placements.length
    const line = lines.get(sheet.stockId) ?? {
      stockId: sheet.stockId,
      width: sheet.width,
      height: sheet.height,
      count: 0,
      unitPrice: price,
      amount: 0,
    }
    line.count += 1
    line.amount += price
    lines.set(sheet.stockId, line)
  }

  const cutRate = nonNeg(pricing.cutRate)
  const cutting = (cutLength / 1000) * cutRate
  const markup = (material + cutting) * (nonNeg(pricing.markupPct) / 100)
  const total = material + cutting + markup
  return {
    priced: material > 0 || cutting > 0,
    lines: [...lines.values()],
    material,
    waste,
    cutting,
    markup,
    total,
    panelCount,
    perPanel: panelCount > 0 ? total / panelCount : 0,
  }
}

const moneyFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtMoney = (amount: number, currency: string) => `${currency}${moneyFormat.format(amount)}`
