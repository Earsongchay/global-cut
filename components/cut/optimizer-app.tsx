"use client"

import { Download, Image as ImageIcon, Layers, LayoutGrid, MoreVertical, Play, Settings2, SquareStack } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useOptimizer } from "@/hooks/use-optimizer"
import { cutListCsv, download, projectToJson, sheetPng, sheetSvg } from "@/lib/cut/export"
import { sheetMetrics } from "@/lib/cut/metrics"
import { expandGroups } from "@/lib/cut/groups"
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
  const [resetOpen, setResetOpen] = useState(false)
  const opt = useOptimizer(project)
  const issues = useMemo(() => validateProject(project), [project])
  const { solution } = opt

  useEffect(() => {
    saveProject(project)
  }, [project])

  const sheets = solution?.sheets ?? []
  const idx = Math.min(sheetIndex, Math.max(0, sheets.length - 1))
  const sheet = sheets[idx] ?? null
  const pieceOrder = useMemo(() => expandGroups(project).pieces.map((p) => p.id), [project])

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
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t("moreActions")} className="text-white hover:bg-slate-700 hover:text-white" />}>
            <MoreVertical />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => fileRef.current?.click()}>{t("loadFile")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!solution} onClick={() => { if (solution) download("cut-list.csv", cutListCsv(solution, unit), "text/csv") }}>{t("exportCsv")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!sheet} onClick={() => { if (solution) download(`sheet-${idx + 1}.svg`, sheetSvg(solution, idx, unit, t), "image/svg+xml") }}>{t("exportSvg")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => download("project.json", projectToJson(project), "application/json")}>{t("save")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!solution} onClick={() => window.print()}>{t("print")}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setResetOpen(true)}>{t("resetData")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ToggleGroup
          aria-label={t("unit")}
          value={[unit]}
          onValueChange={(v) => { if (v[0]) setUnit(v[0] as typeof unit) }}
          variant="outline"
          size="sm"
          spacing={0}
          className="border-slate-600 text-white"
        >
          {UNITS.map((u) => (
            <ToggleGroupItem key={u} value={u} className="border-slate-600 text-xs text-white hover:bg-slate-700 hover:text-white aria-pressed:bg-slate-600 aria-pressed:font-semibold">
              {unitLabel(u)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup
          aria-label={t("language")}
          value={[lang]}
          onValueChange={(v) => { if (v[0]) setLang(v[0] as typeof lang) }}
          variant="outline"
          size="sm"
          spacing={0}
          className="border-slate-600 text-white"
        >
          {(["en", "km"] as const).map((l) => (
            <ToggleGroupItem key={l} value={l} className="border-slate-600 text-xs text-white hover:bg-slate-700 hover:text-white aria-pressed:bg-slate-600 aria-pressed:font-semibold">
              {l === "en" ? "EN" : "ខ្មែរ"}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = "" }} />
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="w-full shrink-0 overflow-y-auto border-r bg-card md:w-[26rem] print:hidden">
          <Section title={t("panels")} count={project.pieces.length} icon={<SquareStack className="size-4" />}>
            <PiecesTable pieces={project.pieces} groups={project.groups ?? []} onChange={(v) => setProject({ ...project, ...v })} />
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
            <Alert variant="destructive" className="rounded-none border-x-0 border-b">
              <AlertDescription>
                <ul className="list-disc pl-4">
                  {[...new Set(issues.map((i) => i.message))].map((m) => <li key={m}>{t(m)}</li>)}
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </aside>

        <main className="flex min-h-[60svh] min-w-0 flex-1 flex-col md:min-h-0">
          <CanvasToolbar view={view} onChange={setView} />
          {(notice || opt.error || (opt.stale && solution)) && (
            <Alert className="rounded-none border-x-0 border-t-0 bg-amber-500/10 py-1.5 print:hidden">
              <AlertDescription className="text-foreground">{t(notice ?? opt.error ?? "staleNotice")}</AlertDescription>
            </Alert>
          )}
          {solution && solution.unplaced.length > 0 && (
            <Alert variant="destructive" className="rounded-none border-x-0 border-t-0 bg-destructive/10">
              <AlertTitle>{t("couldNotPlace")}</AlertTitle>
              <AlertDescription>
              <ul className="list-disc pl-4">
                {solution.unplaced.map((u) => (
                  <li key={u.pieceId + u.reason}>
                    {u.count} × {u.label || t("panelDefault")} {fmt(u.width)}×{fmt(u.height)} {unitName} —{" "}
                    {u.reason === "too-large" ? t("tooLarge") : t("notEnoughStock")}
                  </li>
                ))}
              </ul>
              </AlertDescription>
            </Alert>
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
      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) closePreview() }}>
        <DialogContent className="flex h-[90svh] max-w-[calc(100%-1.5rem)] flex-col sm:max-w-5xl print:hidden">
          <DialogHeader className="flex-row items-center gap-2 pr-10">
            <DialogTitle className="mr-auto">{t("exportPng")}</DialogTitle>
            {preview && (
              <Button render={<a href={preview.url} download={preview.name} />}>
                <Download /> {t("exportPng")}
              </Button>
            )}
          </DialogHeader>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.url} alt={preview.name} className="min-h-0 flex-1 rounded bg-white object-contain" />
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("resetData")}</AlertDialogTitle>
            <AlertDialogDescription>{t("resetConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setProject(defaultProject()); setNotice(null) }}>{t("resetData")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
