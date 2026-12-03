"use client"

import { Maximize, Palette, Ruler, Scissors, Tag, ZoomIn, ZoomOut } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Toggle } from "@/components/ui/toggle"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { SheetResult } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"

const COLORS = ["#f1ead0", "#e8d9e3", "#d5e8dc", "#d6e2f3", "#f3dcd2", "#e3dcf3", "#d2eef0", "#f0e0b8"]

export type ViewOptions = {
  zoom: number
  labels: boolean
  dims: boolean
  colors: boolean
  cuts: boolean
}

export const defaultView: ViewOptions = { zoom: 1, labels: true, dims: true, colors: true, cuts: false }

export function CanvasToolbar({
  view,
  onChange,
}: {
  view: ViewOptions
  onChange: (v: ViewOptions) => void
}) {
  const { t } = useT()
  const tool = (label: string, icon: ReactNode, onClick: () => void) => (
    <Tooltip>
      <TooltipTrigger render={<Button size="icon" variant="ghost" aria-label={label} onClick={onClick} />}>
        {icon}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
  const toggle = (label: string, icon: ReactNode, pressed: boolean, onPressedChange: (v: boolean) => void) => (
    <Tooltip>
      <TooltipTrigger
        render={<Toggle aria-label={label} pressed={pressed} onPressedChange={onPressedChange} className="size-8 data-[pressed]:bg-secondary" />}
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
  return (
    <div role="toolbar" aria-label={t("canvasTools")} className="flex flex-wrap items-center gap-1 border-b px-2 py-1 print:hidden">
      {tool(t("zoomIn"), <ZoomIn />, () => onChange({ ...view, zoom: Math.min(6, view.zoom * 1.25) }))}
      {tool(t("zoomOut"), <ZoomOut />, () => onChange({ ...view, zoom: Math.max(0.4, view.zoom / 1.25) }))}
      {tool(t("fit"), <Maximize />, () => onChange({ ...view, zoom: 1 }))}
      <Separator orientation="vertical" className="mx-1 h-5" />
      {toggle(t("showLabels"), <Tag />, view.labels, (labels) => onChange({ ...view, labels }))}
      {toggle(t("showDims"), <Ruler />, view.dims, (dims) => onChange({ ...view, dims }))}
      {toggle(t("colourPanels"), <Palette />, view.colors, (colors) => onChange({ ...view, colors }))}
      {toggle(t("showCuts"), <Scissors />, view.cuts, (cuts) => onChange({ ...view, cuts }))}
      <span className="ml-2 text-xs text-muted-foreground tabular-nums">{Math.round(view.zoom * 100)}%</span>
    </div>
  )
}

export function SheetCanvas({
  sheet,
  index,
  total,
  view,
  step,
  pieceOrder,
}: {
  sheet: SheetResult
  index: number
  total: number
  view: ViewOptions
  step: number | null
  pieceOrder: string[]
}) {
  const { t } = useT()
  const { fmt, unitName } = useUnit()
  const { width: W, height: H } = sheet
  const f = Math.max(W, H) / 55
  const pad = f * 3.2
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
  const top = sheet.placements.filter((p) => near(p.y, sheet.trim.top))
  const left = sheet.placements.filter((p) => near(p.x, sheet.trim.left))
  const fit = (w: number, h: number, text: string) =>
    Math.min(f, (w * 0.9) / Math.max(1, text.length * 0.6), h * 0.5)

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`}
      role="img"
      data-sheet-svg
      aria-label={t("layoutAria", { n: index + 1, w: `${fmt(W)} ${unitName}`, h: `${fmt(H)} ${unitName}` })}
      style={{ width: `${view.zoom * 100}%` }}
      className="block max-w-none select-none"
    >
      <rect width={W} height={H} fill="#f3f4f6" stroke="#475569" strokeWidth={f / 10} />
      {sheet.placements.map((p, k) => {
        const text = `${p.label ? p.label + " " : ""}${fmt(p.width)}×${fmt(p.height)} ${unitName}`
        const fs = fit(p.width, p.height, text)
        const rot = p.height > p.width * 1.6
        return (
          <g key={k}>
            <rect
              x={p.x}
              y={p.y}
              width={p.width}
              height={p.height}
              fill={view.colors ? COLORS[Math.max(0, pieceOrder.indexOf(p.pieceId)) % COLORS.length] : "#ffffff"}
              stroke="#334155"
              strokeWidth={f / 14}
            />
            {view.labels && (
              <text
                x={p.x + p.width / 2}
                y={p.y + p.height / 2}
                fontSize={rot ? fit(p.height, p.width, text) : fs}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#0f172a"
                transform={rot ? `rotate(-90 ${p.x + p.width / 2} ${p.y + p.height / 2})` : undefined}
              >
                {text}
              </text>
            )}
          </g>
        )
      })}

      {view.cuts &&
        sheet.cuts.map((c, k) => {
          if (step !== null && k > step) return null
          const active = step === k
          const pos = (c.direction === "h" ? c.region.y : c.region.x) + c.offset
          const x = c.direction === "h" ? c.region.x : pos
          const y = c.direction === "h" ? pos : c.region.y
          return (
            <line
              key={k}
              x1={x}
              y1={y}
              x2={c.direction === "h" ? x + c.length : x}
              y2={c.direction === "h" ? y : y + c.length}
              stroke={active ? "#dc2626" : "#64748b"}
              strokeWidth={f / (active ? 5 : 12)}
              strokeDasharray={active ? undefined : `${f / 2}`}
            />
          )
        })}
      {!view.cuts && step !== null && sheet.cuts[step] && (
        <ActiveCut cut={sheet.cuts[step]} f={f} />
      )}

      <text x={0} y={H + f * 2.8} fontSize={f} fontWeight="bold" fill="#334155">
        {t("sheetTitle", { n: index + 1, total, w: fmt(W), h: fmt(H), unit: unitName })}
      </text>

      {view.dims && (
        <g fill="#64748b" fontSize={f * 0.9} textAnchor="middle">
          {top.map((p, k) => (
            <text key={`t${k}`} x={p.x + p.width / 2} y={-f * 0.5}>{fmt(p.width)} {unitName}</text>
          ))}
          {left.map((p, k) => (
            <text key={`l${k}`} transform={`translate(${-f * 0.5} ${p.y + p.height / 2}) rotate(-90)`}>
              {fmt(p.height)} {unitName}
            </text>
          ))}
          <text x={W / 2} y={H + f * 1.6} fill="#dc2626">{fmt(W)} {unitName}</text>
          <text transform={`translate(${W + f * 1.6} ${H / 2}) rotate(-90)`} fill="#dc2626">{fmt(H)} {unitName}</text>
        </g>
      )}
    </svg>
  )
}

function ActiveCut({ cut, f }: { cut: SheetResult["cuts"][number]; f: number }) {
  const pos = (cut.direction === "h" ? cut.region.y : cut.region.x) + cut.offset
  const x = cut.direction === "h" ? cut.region.x : pos
  const y = cut.direction === "h" ? pos : cut.region.y
  return (
    <line
      x1={x}
      y1={y}
      x2={cut.direction === "h" ? x + cut.length : x}
      y2={cut.direction === "h" ? y : y + cut.length}
      stroke="#dc2626"
      strokeWidth={f / 5}
    />
  )
}
