"use client"

import { Play, Scissors } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cutRows } from "@/lib/cut/sequence"
import type { SheetResult } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"
import { Card } from "./summary-card"

export function CutSequenceCard({
  sheet,
  sheetCount,
  kerf,
  step,
  onStep,
}: {
  sheet: SheetResult | null
  sheetCount: number
  kerf: number
  step: number | null
  onStep: (s: number | null) => void
}) {
  const { t } = useT()
  const { fmt, unitName } = useUnit()
  const rows = sheet ? cutRows(sheet, kerf, t("surplus"), fmt, unitName) : []
  return (
    <Card title={t("cutSequence")} icon={<Scissors className="size-4" />}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div>
          <p className="text-xs font-semibold text-sky-700">{t("guidedCutting")}</p>
          <p className="text-sm font-medium">
            {t("cutsCount", { n: rows.length })} <span className="font-normal text-muted-foreground">· {t(sheetCount === 1 ? "sheetsOne" : "sheetsMany", { n: sheetCount })}</span>
          </p>
        </div>
        {step === null ? (
          <Button className="bg-indigo-600 text-white hover:bg-indigo-700" disabled={rows.length === 0} onClick={() => onStep(0)}>
            <Play /> {t("start")}
          </Button>
        ) : (
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={step === 0} onClick={() => onStep(step - 1)}>{t("back")}</Button>
            <Button size="sm" disabled={step >= rows.length - 1} onClick={() => onStep(step + 1)}>{t("next")}</Button>
            <Button size="sm" variant="ghost" onClick={() => onStep(null)}>{t("stop")}</Button>
          </div>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="px-3 pb-3 text-sm text-muted-foreground">{sheet ? t("noCuts") : t("noResult")}</p>
      ) : (
        <div className="max-h-80 overflow-auto px-3 pb-3 text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b text-left font-semibold">
                <th className="py-1 pr-2">#</th><th className="pr-2">{t("colPanel")}</th><th className="pr-2">{t("colCut")}</th><th>{t("colResult")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.index}
                  onClick={() => onStep(r.index)}
                  aria-current={step === r.index}
                  className={`cursor-pointer align-top tabular-nums ${step === r.index ? "bg-red-100 font-medium" : r.index % 2 ? "" : "bg-muted/50"}`}
                >
                  <td className="py-1 pr-2">{r.index + 1}</td>
                  <td className="pr-2">{r.panel}</td>
                  <td className="pr-2">{r.cut}</td>
                  <td>{r.results.join("  \\  ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
