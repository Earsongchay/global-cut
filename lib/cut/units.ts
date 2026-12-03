/**
 * Project data (and the solver) always work in millimetres. The unit is only a display
 * preference: values are converted on the way into inputs, labels and exports.
 */
export type Unit = "m" | "cm" | "mm" | "in"

export const UNITS: readonly Unit[] = ["m", "cm", "mm", "in"]

const MM_PER: Record<Unit, number> = { m: 1000, cm: 10, mm: 1, in: 25.4 }
const LABEL_DECIMALS: Record<Unit, number> = { m: 4, cm: 3, mm: 2, in: 3 }

const round = (n: number, decimals: number) => {
  const k = 10 ** decimals
  return Math.round(n * k) / k
}

export const isUnit = (v: unknown): v is Unit => v === "m" || v === "cm" || v === "mm" || v === "in"

export const toMm = (value: number, unit: Unit) => value * MM_PER[unit]

/** Length for an input field: rounded just enough to hide float noise from the round trip. */
export const fromMm = (mm: number, unit: Unit) => round(mm / MM_PER[unit], 6)

/** Length for display text, e.g. "24.5". */
export const fmtLen = (mm: number, unit: Unit) => String(round(mm / MM_PER[unit], LABEL_DECIMALS[unit]))

/** Convert an area in mm² to unit². */
export const areaFromMm2 = (mm2: number, unit: Unit) => mm2 / MM_PER[unit] ** 2
