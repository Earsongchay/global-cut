"use client"

import { BarChart3 } from "lucide-react"
import { useState } from "react"
import { fmt, solutionMetrics } from "@/lib/cut/metrics"
import type { Project, Solution } from "@/lib/cut/types"
import { useT } from "@/lib/i18n/provider"

const n = (v: number) => Math.round(v).toLocaleString("en-US")

export function Card({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-md border bg-card">
      <h2 className="flex items-center gap-2 bg-slate-200 px-3 py-2 text-sm font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  )
}

export function SummaryCard({ solution, project }: { solution: Solution | null; project: Project }) {
  const { t } = useT()
  const [tab, setTab] = useState<"total" | "settings">("total")
  const m = solution ? solutionMetrics(solution) : null
  const rows: [string, string][] =
    tab === "total" && m && solution
      ? [
          [t("sheetsUsed"), sheetsUsed(solution)],
          [t("panelArea"), `${n(m.pieceArea)}  \\  ${pct(m.pieceArea, m.stockArea)}`],
          [t("offcutArea"), `${n(m.wasteArea)}  \\  ${pct(m.wasteArea, m.stockArea)}`],
          [t("cuts"), String(m.cutCount)],
          [t("cutLength"), n(m.cutLength)],
          [t("panelsCount"), String(solution.sheets.reduce((a, s) => a + s.placements.length, 0))],
          [t("offcuts"), String(m.offcutCount)],
          ...(solution.unplaced.length
            ? ([[t("notPlaced"), String(solution.unplaced.reduce((a, u) => a + u.count, 0))]] as [string, string][])
            : []),
        ]
      : tab === "settings"
        ? [
            [t("kerfAria"), `${fmt(project.settings.kerf)} mm`],
            [t("rotation"), project.settings.allowRotation ? t("allowed") : t("off")],
            [t("sheetTypes"), String(project.stock.filter((s) => s.enabled).length)],
            [t("panelRows"), String(project.pieces.filter((p) => p.enabled).length)],
          ]
        : []

  return (
    <Card title={t("summary")} icon={<BarChart3 className="size-4" />}>
      <div className="p-2">
        <div role="tablist" className="mb-2 grid grid-cols-2 rounded-md bg-muted p-0.5 text-xs">
          {(["total", "settings"] as const).map((tabKey) => (
            <button
              key={tabKey}
              role="tab"
              aria-selected={tab === tabKey}
              onClick={() => setTab(tabKey)}
              className={`rounded py-1.5 font-medium ${tab === tabKey ? "bg-background text-sky-700 shadow-sm" : "text-muted-foreground"}`}
            >
              {t(tabKey)}
            </button>
          ))}
        </div>
        {rows.length === 0 ? (
          <p className="p-2 text-sm text-muted-foreground">{t("pressCalculate")}</p>
        ) : (
          <dl className="text-sm">
            {rows.map(([k, v], i) => (
              <div key={k} className={`grid grid-cols-[7rem_1fr] px-1 py-1 ${i % 2 ? "" : "bg-muted/50"}`}>
                <dt>{k}</dt>
                <dd className="tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Card>
  )
}

const pct = (a: number, total: number) => (total ? `${Math.round((a / total) * 100)}%` : "0%")

function sheetsUsed(solution: Solution) {
  const by = new Map<string, number>()
  for (const s of solution.sheets) {
    const k = `${fmt(s.width)}×${fmt(s.height)}`
    by.set(k, (by.get(k) ?? 0) + 1)
  }
  return [...by].map(([k, c]) => `${k} ×${c}`).join(", ") || "0"
}
