import type { Group, Piece, Project } from "./types"

/**
 * Flattens groups into plain pieces: a group with quantity N becomes N copies of each of its
 * panels, labelled "Group #k · Panel". Disabled pieces and disabled groups are dropped.
 */
export function expandGroups(project: Project): Project {
  const groups = new Map((project.groups ?? []).map((g) => [g.id, g]))
  const pieces: Piece[] = []
  for (const p of project.pieces) {
    if (p.enabled === false) continue
    const g = p.groupId ? groups.get(p.groupId) : undefined
    if (!g) {
      pieces.push(p)
      continue
    }
    if (g.enabled === false) continue
    const count = Number.isFinite(g.qty) ? Math.max(0, Math.floor(g.qty)) : 0
    for (let k = 1; k <= count; k++) {
      const name = count > 1 ? `${g.name} #${k}` : g.name
      pieces.push({ ...p, id: count > 1 ? `${p.id}#${k}` : p.id, label: p.label ? `${name} · ${p.label}` : name })
    }
  }
  return { ...project, pieces }
}

export const validGroupQty = (g: Group) => Number.isInteger(g.qty) && g.qty >= 1
