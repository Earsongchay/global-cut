import type { MessageKey } from "@/lib/i18n/messages"
import { fmtLen, type Unit } from "./units"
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

export function cutListCsv(solution: Solution, unit: Unit = "mm"): string {
  const fmt = (mm: number) => fmtLen(mm, unit)
  const rows = [["sheet", "stock", "piece", "copy", `x (${unit})`, `y (${unit})`, `width (${unit})`, `height (${unit})`, "rotated"]]
  solution.sheets.forEach((s, i) =>
    s.placements.forEach((p) =>
      rows.push([String(i + 1), s.label, p.label, String(p.copy), fmt(p.x), fmt(p.y), fmt(p.width), fmt(p.height), String(p.rotated)])
    )
  )
  return rows.map((r) => r.map(csvCell).join(",")).join("\n")
}

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string

const UNIT_KEYS: Record<Unit, MessageKey> = { m: "unitM", cm: "unitCm", mm: "unitMm", in: "unitIn" }
const FONT = "Arial, Helvetica, 'Noto Sans Khmer', sans-serif"

export function sheetSvg(solution: Solution, index: number, unit: Unit, t: Translate): string {
  const fmt = (mm: number) => fmtLen(mm, unit)
  const s = solution.sheets[index]
  const unitName = t(UNIT_KEYS[unit])
  const f = Math.max(s.width, s.height) / 55
  const pad = f * 3
  const head = f * 3
  const W = s.width + pad * 2
  const H = s.height + pad * 2 + head
  const rects = s.placements
    .map((p) => {
      const text = `${p.label ? p.label + " " : ""}${fmt(p.width)}×${fmt(p.height)} ${unitName}`
      const rot = p.height > p.width * 1.6
      const along = rot ? p.height : p.width
      const across = rot ? p.width : p.height
      const fs = Math.min(f * 1.1, (along * 0.9) / Math.max(1, text.length * 0.6), across * 0.5)
      const cx = p.x + p.width / 2
      const cy = p.y + p.height / 2
      return (
        `<rect x="${p.x}" y="${p.y}" width="${p.width}" height="${p.height}" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="${f / 12}"/>` +
        `<text x="${cx}" y="${cy}" font-size="${fs}" font-family="${FONT}" fill="#0f172a" text-anchor="middle" dominant-baseline="middle"${
          rot ? ` transform="rotate(-90 ${cx} ${cy})"` : ""
        }>${esc(text)}</text>`
      )
    })
    .join("")
  const title = t("sheetTitle", { n: index + 1, total: solution.sheets.length, w: fmt(s.width), h: fmt(s.height), unit: unitName })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<rect width="${W}" height="${H}" fill="#ffffff"/>` +
    `<text x="${pad}" y="${pad * 0.4 + head / 2}" font-size="${f * 1.6}" font-weight="bold" font-family="${FONT}" fill="#0f172a" dominant-baseline="middle">${esc(title)}</text>` +
    `<g transform="translate(${pad} ${pad + head})"><rect width="${s.width}" height="${s.height}" fill="#f1f5f9" stroke="#334155" stroke-width="${f / 8}"/>${rects}</g>` +
    `</svg>`
  )
}

const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)

/** Rasterise the sheet SVG exactly as it is drawn on screen (same view options, colours and labels). */
export async function sheetPng(svgEl: SVGSVGElement, target = 2400): Promise<Blob> {
  const [x, y, w, h] = svgEl.getAttribute("viewBox")!.split(/\s+/).map(Number)
  const clone = svgEl.cloneNode(true) as SVGSVGElement
  clone.removeAttribute("style")
  clone.removeAttribute("class")
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  clone.setAttribute("width", String(w))
  clone.setAttribute("height", String(h))
  clone.setAttribute("font-family", FONT)
  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect")
  bg.setAttribute("x", String(x))
  bg.setAttribute("y", String(y))
  bg.setAttribute("width", String(w))
  bg.setAttribute("height", String(h))
  bg.setAttribute("fill", "#ffffff")
  clone.insertBefore(bg, clone.firstChild)
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = target / Math.max(w, h)
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((res, rej) => canvas.toBlob((blob) => (blob ? res(blob) : rej(new Error("png"))), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
