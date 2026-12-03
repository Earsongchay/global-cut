"use client"

import { Download, Image as ImageIcon, Layers, LayoutGrid, MoreVertical, Play, Settings2, SquareStack } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { useOptimizer } from "@/hooks/use-optimizer"
import { cutListCsv, download, projectToJson, sheetPng, sheetSvg } from "@/lib/cut/export"
import { sheetMetrics } from "@/lib/cut/metrics"
import { defaultProject, loadProject, parseProject, saveProject } from "@/lib/cut/storage"
import type { Project } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { UNITS } from "@/lib/cut/units"
import { validateProject } from "@/lib/cut/validate"
import { useT } from "@/lib/i18n/provider"
import { CutSequenceCard } from "./cut-sequence-card"
import { OptionsPanel } from "./options-panel"
import { PiecesTable } from "./pieces-table"
import { Section } from "./section"
import { CanvasToolbar, SheetCanvas, defaultView, type ViewOptions } from "./sheet-canvas"
import { StockTable } from "./stock-table"
import { SummaryCard } from "./summary-card"

export function OptimizerApp() {
  const { t, lang, setLang } = useT()
  const { unit, unitName, setUnit, fmt, label: unitLabel } = useUnit()
  const [project, setProject] = useState<Project>(() => loadProject() ?? defaultProject())
  const [notice, setNotice] = useState<string | null>(null)
  const [pngBusy, setPngBusy] = useState(false)
  const [sheetIndex, setSheetIndex] = useState(0)
  const [step, setStep] = useState<number | null>(null)
  const [view, setView] = useState<ViewOptions>(defaultView)
  const fileRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDetailsElement>(null)
  const opt = useOptimizer(project)
  const issues = useMemo(() => validateProject(project), [project])
  const { solution } = opt

  useEffect(() => {
    saveProject(project)
  }, [project])

  const sheets = solution?.sheets ?? []
  const idx = Math.min(sheetIndex, Math.max(0, sheets.length - 1))
  const sheet = sheets[idx] ?? null
  const pieceOrder = useMemo(() => project.pieces.map((p) => p.id), [project.pieces])

  const importFile = async (file: File) => {
    try {
      setProject(parseProject(await file.text()))
      setNotice(null)
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "errReadFile")
    }
  }
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null)
  const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url)
    setPreview(null)
  }
  const showPng = () => {
    const svg = document.querySelector<SVGSVGElement>("svg[data-sheet-svg]")
    if (!svg || pngBusy) return
    setPngBusy(true)
    sheetPng(svg)
      .then((b) => setPreview({ url: URL.createObjectURL(b), name: `sheet-${idx + 1}.png` }))
      .catch(() => setNotice("pngFailed"))
      .finally(() => setPngBusy(false))
  }
  const closeMenu = () => menuRef.current?.removeAttribute("open")
  const calculate = () => {
    setStep(null)
    setSheetIndex(0)
    opt.calculate()
  }

  return (
    <div className="flex min-h-svh flex-col md:h-svh">
      <header className="flex flex-wrap items-center gap-2 bg-slate-900 px-3 py-2 text-white print:hidden">
        <LayoutGrid className="size-5" aria-hidden />
        <h1 className="mr-auto text-base font-semibold">{t("appTitle")} <span className="hidden font-normal text-slate-400 sm:inline">{t("appSubtitle")}</span></h1>
        <Button
          className="bg-green-600 text-white hover:bg-green-700"
          onClick={calculate}
          disabled={issues.length > 0 || opt.running}
        >
          <Play /> <span className={opt.running ? "" : "max-sm:sr-only"}>{opt.running ? t("calculating", { pct: Math.round(opt.progress * 100) }) : t("calculate")}</span>
        </Button>
        {opt.running && (
          <Button variant="outline" className="border-slate-600 bg-transparent text-white hover:bg-slate-700" onClick={opt.cancel}>
            {t("cancel")}
          </Button>
        )}
        <Button
          className="bg-sky-500 font-semibold text-white ring-2 ring-sky-300 hover:bg-sky-600"
          disabled={!sheet || pngBusy}
          onClick={showPng}
        >
          <ImageIcon /> <span className="max-sm:sr-only">{pngBusy ? t("pngSaving") : t("exportPng")}</span>
        </Button>
        <details ref={menuRef} className="relative">
          <summary aria-label={t("moreActions")} className="flex size-8 cursor-pointer list-none items-center justify-center rounded-lg hover:bg-slate-700 [&::-webkit-details-marker]:hidden">
            <MoreVertical className="size-5" />
          </summary>
          <div className="absolute right-0 z-20 mt-1 flex w-44 max-w-[calc(100vw-1rem)]flex-col rounded-md border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
            <MenuItem onClick={() => { closeMenu(); fileRef.current?.click() }}>{t("loadFile")}</MenuItem>
            <MenuItem disabled={!solution} onClick={() => { closeMenu(); if (solution) download("cut-list.csv", cutListCsv(solution, unit), "text/csv") }}>{t("exportCsv")}</MenuItem>
            <MenuItem disabled={!sheet} onClick={() => { closeMenu(); if (solution) download(`sheet-${idx + 1}.svg`, sheetSvg(solution, idx, unit, t), "image/svg+xml") }}>{t("exportSvg")}</MenuItem>
            <MenuItem onClick={() => { closeMenu(); download("project.json", projectToJson(project), "application/json") }}>{t("save")}</MenuItem>
            <MenuItem disabled={!solution} onClick={() => { closeMenu(); window.print() }}>{t("print")}</MenuItem>
            <MenuItem onClick={() => { closeMenu(); if (confirm(t("resetConfirm"))) { setProject(defaultProject()); setNotice(null) } }}>{t("resetData")}</MenuItem>
          </div>
        </details>
        <div role="group" aria-label={t("unit")} className="flex overflow-hidden rounded-lg border border-slate-600 text-xs">
          {UNITS.map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}
              className={`px-2.5 py-1.5 sm:px-2 sm:py-1 ${unit === u ? "bg-slate-600 font-semibold" : "hover:bg-slate-700"}`}>
              {unitLabel(u)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("language")} className="flex overflow-hidden rounded-lg border border-slate-600 text-xs">
          {(["en", "km"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
              className={`px-2.5 py-1.5 sm:px-2 sm:py-1 ${lang === l ? "bg-slate-600 font-semibold" : "hover:bg-slate-700"}`}>
              {l === "en" ? "EN" : "ខ្មែរ"}
            </button>
          ))}
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = "" }} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="w-full shrink-0 overflow-y-auto border-r bg-card md:w-[26rem] print:hidden">
          <Section title={t("panels")} count={project.pieces.length} icon={<SquareStack className="size-4" />}>
            <PiecesTable pieces={project.pieces} onChange={(pieces) => setProject({ ...project, pieces })} />
          </Section>
          <Section title={t("stockSheets")} count={project.stock.length} icon={<Layers className="size-4" />}>
            <StockTable stock={project.stock} onChange={(stock) => setProject({ ...project, stock })} />
          </Section>
          <Section title={t("options")} icon={<Settings2 className="size-4" />}>
            <OptionsPanel
              settings={project.settings}
              onChange={(settings) => setProject({ ...project, settings })}
              pricing={project.pricing}
              onPricingChange={(pricing) => setProject({ ...project, pricing })}
            />
          </Section>
          {issues.length > 0 && (
            <ul role="alert" className="list-disc p-3 pl-7 text-sm text-destructive">
              {[...new Set(issues.map((i) => i.message))].map((m) => <li key={m}>{t(m)}</li>)}
            </ul>
          )}
        </aside>

        <main className="flex min-h-[60svh] min-w-0 flex-1 flex-col md:min-h-0">
          <CanvasToolbar view={view} onChange={setView} />
          {(notice || opt.error || (opt.stale && solution)) && (
            <div role="status" className="border-b bg-amber-500/10 px-3 py-1.5 text-sm print:hidden">
              {t(notice ?? opt.error ?? "staleNotice")}
            </div>
          )}
          {solution && solution.unplaced.length > 0 && (
            <div role="alert" className="border-b bg-destructive/10 px-3 py-2 text-sm">
              <p className="font-medium text-destructive">{t("couldNotPlace")}</p>
              <ul className="list-disc pl-5">
                {solution.unplaced.map((u) => (
                  <li key={u.pieceId + u.reason}>
                    {u.count} × {u.label || t("panelDefault")} {fmt(u.width)}×{fmt(u.height)} {unitName} —{" "}
                    {u.reason === "too-large" ? t("tooLarge") : t("notEnoughStock")}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sheet && (
            <div className="flex flex-wrap items-center gap-2 border-b px-3 py-1.5 text-sm print:hidden">
              <Button size="sm" variant="outline" disabled={idx === 0} onClick={() => { setSheetIndex(idx - 1); setStep(null) }}>{t("previous")}</Button>
              <span className="tabular-nums">{t("sheetOf", { n: idx + 1, total: sheets.length })}</span>
              <Button size="sm" variant="outline" disabled={idx >= sheets.length - 1} onClick={() => { setSheetIndex(idx + 1); setStep(null) }}>{t("next")}</Button>
              <span className="text-muted-foreground">
                {fmt(sheet.width)}×{fmt(sheet.height)} {unitName} · {t("waste", { pct: fmt(sheetMetrics(sheet).wastePct) })}
              </span>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-auto bg-background p-3">
            {sheet ? (
              <SheetCanvas sheet={sheet} index={idx} total={sheets.length} view={view} step={step} pieceOrder={pieceOrder} />
            ) : (
              <p className="m-auto p-6 text-center text-sm text-muted-foreground">
                {t("addPanelsHint")} <strong>{t("calculate")}</strong>.
              </p>
            )}
          </div>
        </main>

        <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-l bg-muted/30 p-3 md:w-80">
          <SummaryCard solution={solution} project={project} />
          <CutSequenceCard
            sheet={sheet}
            sheetCount={sheets.length}
            kerf={project.settings.kerf}
            step={step}
            onStep={setStep}
          />
        </aside>
      </div>
      {preview && (
        <div role="dialog" aria-modal="true" aria-label={t("exportPng")} className="fixed inset-0 z-50 flex flex-col gap-3 bg-black/70 p-3 print:hidden" onClick={closePreview}>
          <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            <a href={preview.url} download={preview.name} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-500 px-3 text-sm font-semibold text-white hover:bg-sky-600">
              <Download className="size-4" /> {t("exportPng")}
            </a>
            <Button variant="outline" className="bg-white" onClick={closePreview}>{t("close")}</Button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt={preview.name} className="min-h-0 flex-1 rounded bg-white object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  )
}

function MenuItem({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      className="rounded px-2 py-1.5 text-left hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent">
      {children}
    </button>
  )
}
