"use client"

import { BarChart3 } from "lucide-react"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { defaultPricing, estimateCost, fmtMoney } from "@/lib/cut/cost"
import { solutionMetrics } from "@/lib/cut/metrics"
import type { Project, Solution } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { areaFromMm2, fromMm } from "@/lib/cut/units"
import { useT } from "@/lib/i18n/provider"

const TABS = ["total", "cost", "settings"] as const

export function PanelCard({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="bg-muted px-3 py-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">{children}</CardContent>
    </Card>
  )
}

export function SummaryCard({ solution, project }: { solution: Solution | null; project: Project }) {
  const { t } = useT()
  const { unit, unitName, fmt } = useUnit()
  const [tab, setTab] = useState<(typeof TABS)[number]>("total")
  const m = solution ? solutionMetrics(solution) : null
  const n = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: unit === "m" ? 2 : 0 })
  const area = (mm2: number) => `${n(areaFromMm2(mm2, unit))} ${unitName}²`
  const pricing = { ...defaultPricing, ...project.pricing }
  const cost = solution ? estimateCost(solution, project) : null
  const money = (v: number) => fmtMoney(v, pricing.currency)
  const costRows: [string, string][] =
    cost && cost.priced
      ? [
          [t("costMaterial"), money(cost.material)],
          ...(cost.lines.length > 1 || cost.lines[0]?.count > 1
            ? cost.lines.map((l): [string, string] => [`· ${fmt(l.width)}×${fmt(l.height)} ${unitName} ×${l.count}`, money(l.amount)])
            : []),
          ...(cost.cutting > 0 ? ([[t("costCutting"), money(cost.cutting)]] as [string, string][]) : []),
          ...(cost.markup > 0 ? ([[t("costMarkup", { pct: pricing.markupPct }), money(cost.markup)]] as [string, string][]) : []),
          [t("total"), money(cost.total)],
          [t("costPerPanel"), money(cost.perPanel)],
          [t("costWaste"), money(cost.waste)],
        ]
      : []
  const rows: [string, string][] =
    tab === "total" && m && solution
      ? [
          [t("sheetsUsed"), sheetsUsed(solution, fmt, unitName)],
          [t("panelArea"), `${area(m.pieceArea)}  \\  ${pct(m.pieceArea, m.stockArea)}`],
          [t("offcutArea"), `${area(m.wasteArea)}  \\  ${pct(m.wasteArea, m.stockArea)}`],
          [t("cuts"), String(m.cutCount)],
          [t("cutLength"), `${n(fromMm(m.cutLength, unit))} ${unitName}`],
          [t("panelsCount"), String(solution.sheets.reduce((a, s) => a + s.placements.length, 0))],
          [t("offcuts"), String(m.offcutCount)],
          ...(solution.unplaced.length
            ? ([[t("notPlaced"), String(solution.unplaced.reduce((a, u) => a + u.count, 0))]] as [string, string][])
            : []),
        ]
      : tab === "cost"
        ? costRows
        : tab === "settings"
        ? [
            [t("kerfAria"), `${fmt(project.settings.kerf)} ${unitName}`],
            [t("rotation"), project.settings.allowRotation ? t("allowed") : t("off")],
            [t("sheetTypes"), String(project.stock.filter((s) => s.enabled).length)],
            [t("panelRows"), String(project.pieces.filter((p) => p.enabled).length)],
          ]
        : []

  return (
    <PanelCard title={t("summary")} icon={<BarChart3 className="size-4" />}>
      <div className="p-2">
        <Tabs value={tab} onValueChange={(v) => setTab(v as (typeof TABS)[number])} className="mb-2">
          <TabsList className="grid w-full grid-cols-3">
            {TABS.map((tabKey) => (
              <TabsTrigger key={tabKey} value={tabKey}>{t(tabKey)}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {rows.length === 0 ? (
          <p className="p-2 text-sm text-muted-foreground">
            {tab === "cost" && solution ? t("costHint") : t("pressCalculate")}
          </p>
        ) : (
          <dl className="text-sm">
            {rows.map(([k, v], i) => (
              <div key={`${k}-${i}`} className={`grid grid-cols-[7rem_1fr] px-1 py-1 ${i % 2 ? "" : "bg-muted/50"}`}>
                <dt>{k}</dt>
                <dd className="tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </PanelCard>
  )
}

const pct = (a: number, total: number) => (total ? `${Math.round((a / total) * 100)}%` : "0%")

function sheetsUsed(solution: Solution, fmt: (mm: number) => string, unitName: string) {
  const by = new Map<string, number>()
  for (const s of solution.sheets) {
    const k = `${fmt(s.width)}×${fmt(s.height)} ${unitName}`
    by.set(k, (by.get(k) ?? 0) + 1)
  }
  return [...by].map(([k, c]) => `${k} ×${c}`).join(", ") || "0"
}
