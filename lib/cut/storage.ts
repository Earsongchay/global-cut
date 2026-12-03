import { defaultPricing } from "./cost"
import type { Group, Piece, Project, StockSheet } from "./types"

const KEY = "global-cut:project:v1"

export const emptyTrim = { left: 0, right: 0, top: 0, bottom: 0 }

export const newId = () => Math.random().toString(36).slice(2, 10)

export const newStock = (over: Partial<StockSheet> = {}): StockSheet => ({
  id: newId(),
  label: "Glass",
  width: 2440,
  height: 1830,
  qty: 1,
  enabled: true,
  trim: { ...emptyTrim },
  price: 0,
  ...over,
})

export const newPiece = (over: Partial<Piece> = {}): Piece => ({
  id: newId(),
  label: "",
  width: 600,
  height: 400,
  qty: 1,
  enabled: true,
  rotatable: true,
  ...over,
})

export const newGroup = (over: Partial<Group> = {}): Group => ({
  id: newId(),
  name: "Group",
  qty: 1,
  enabled: true,
  ...over,
})

export const defaultProject = (): Project => ({
  version: 1,
  stock: [newStock()],
  pieces: [newPiece({ label: "A", qty: 4 })],
  settings: { kerf: 3, allowRotation: true },
  pricing: { ...defaultPricing },
})

export function parseProject(text: string): Project {
  const raw = JSON.parse(text)
  if (!raw || raw.version !== 1 || !Array.isArray(raw.stock) || !Array.isArray(raw.pieces))
    throw new Error("errInvalidProject")
  return {
    version: 1,
    stock: raw.stock.map((s: Partial<StockSheet>) => newStock({ ...s, trim: { ...emptyTrim, ...s.trim } })),
    pieces: raw.pieces.map((p: Partial<Piece>) => newPiece(p)),
    groups: Array.isArray(raw.groups) ? raw.groups.map((g: Partial<Group>) => newGroup(g)) : [],
    settings: { kerf: 3, allowRotation: true, ...raw.settings },
    pricing: { ...defaultPricing, ...raw.pricing },
  }
}

export function loadProject(): Project | null {
  try {
    const text = localStorage.getItem(KEY)
    return text ? parseProject(text) : null
  } catch {
    return null
  }
}

export function saveProject(project: Project) {
  try {
    localStorage.setItem(KEY, JSON.stringify(project))
  } catch {
    // storage unavailable or full; the app keeps working in memory
  }
}
