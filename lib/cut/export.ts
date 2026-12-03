import { fmt } from "./metrics"
import type { Project, Solution } from "./types"

export function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export const projectToJson = (p: Project) => JSON.stringify(p, null, 2)

const csvCell = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`

export function cutListCsv(solution: Solution): string {
  const rows = [["sheet", "stock", "piece", "copy", "x", "y", "width", "height", "rotated"]]
  solution.sheets.forEach((s, i) =>
    s.placements.forEach((p) =>
      rows.push([String(i + 1), s.label, p.label, String(p.copy), fmt(p.x), fmt(p.y), fmt(p.width), fmt(p.height), String(p.rotated)])
    )
  )
  return rows.map((r) => r.map(csvCell).join(",")).join("\n")
}

export function sheetSvg(solution: Solution, index: number): string {
  const s = solution.sheets[index]
  const rects = s.placements
    .map(
      (p) =>
        `<rect x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>` +
        `<text x="${p.x + p.width / 2}" y="${p.y + p.height / 2}" font-size="${Math.max(
          14,
          Math.min(p.width, p.height) / 6
        )}" text-anchor="middle" dominant-baseline="middle">${esc(p.label || "")} ${fmt(p.width)}×${fmt(p.height)}</text>`
    )
    .join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.width} ${s.height}" width="${s.width}" height="${s.height}"><rect width="${s.width}" height="${s.height}" fill="#f8fafc" stroke="#334155" stroke-width="4"/>${rects}</svg>`
}

const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)
