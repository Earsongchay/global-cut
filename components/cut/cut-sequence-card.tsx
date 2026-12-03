"use client"

import { Play, Scissors } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cutRows } from "@/lib/cut/sequence"
import type { SheetResult } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"
import { PanelCard } from "./summary-card"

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
    <PanelCard title={t("cutSequence")} icon={<Scissors className="size-4" />}>
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div>
          <p className="text-xs font-semibold text-sky-700">{t("guidedCutting")}</p>
          <p className="text-sm font-medium">
            {t("cutsCount", { n: rows.length })} <Badge variant="secondary" className="ml-1">{t(sheetCount === 1 ? "sheetsOne" : "sheetsMany", { n: sheetCount })}</Badge>
          </p>
        </div>
        {step === null ? (
          <Button disabled={rows.length === 0} onClick={() => onStep(0)}>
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
          <Table className="text-xs">
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead><TableHead>{t("colPanel")}</TableHead><TableHead>{t("colCut")}</TableHead><TableHead>{t("colResult")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow
                  key={r.index}
                  onClick={() => onStep(r.index)}
                  aria-current={step === r.index}
                  data-state={step === r.index ? "selected" : undefined}
                  className="cursor-pointer align-top tabular-nums"
                >
                  <TableCell className="whitespace-normal">{r.index + 1}</TableCell>
                  <TableCell className="whitespace-normal">{r.panel}</TableCell>
                  <TableCell className="whitespace-normal">{r.cut}</TableCell>
                  <TableCell className="whitespace-normal">{r.results.join("  \\  ")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </PanelCard>
  )
}
