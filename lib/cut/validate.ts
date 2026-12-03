import type { MessageKey } from "@/lib/i18n/messages"
import { expandGroups, validGroupQty } from "./groups"
import type { Project } from "./types"

/** `message` is an i18n key (see lib/i18n/messages.ts). */
export type ValidationIssue = { field: string; message: MessageKey }

const isPositive = (n: number) => Number.isFinite(n) && n > 0

export function validateProject(input: Project): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const project: Project = {
    ...input,
    ...expandGroups(input),
    stock: input.stock.filter((s) => s.enabled !== false),
  }
  for (const g of input.groups ?? [])
    if (g.enabled !== false && !validGroupQty(g)) issues.push({ field: `group:${g.id}`, message: "vGroupQty" })
  if (!(project.settings.kerf >= 0))
    issues.push({ field: "kerf", message: "vKerf" })

  if (project.stock.length === 0)
    issues.push({ field: "stock", message: "vNoStock" })
  if (project.pieces.length === 0)
    issues.push({ field: "pieces", message: "vNoPieces" })

  for (const s of project.stock) {
    if (!isPositive(s.width) || !isPositive(s.height))
      issues.push({ field: `stock:${s.id}`, message: "vSheetSize" })
    if (!Number.isInteger(s.qty) || s.qty < 1)
      issues.push({ field: `stock:${s.id}`, message: "vSheetQty" })
    const t = s.trim
    if (
      t.left < 0 || t.right < 0 || t.top < 0 || t.bottom < 0 ||
      t.left + t.right >= s.width || t.top + t.bottom >= s.height
    )
      issues.push({ field: `stock:${s.id}`, message: "vTrim" })
  }
  for (const p of project.pieces) {
    if (!isPositive(p.width) || !isPositive(p.height))
      issues.push({ field: `piece:${p.id}`, message: "vPieceSize" })
    if (!Number.isInteger(p.qty) || p.qty < 1)
      issues.push({ field: `piece:${p.id}`, message: "vPieceQty" })
  }
  return issues
}
