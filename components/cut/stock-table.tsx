"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { newStock } from "@/lib/cut/storage"
import type { StockSheet } from "@/lib/cut/types"
import { useT } from "@/lib/i18n/provider"
import { Cell, Header, RowTools, num } from "./rows"

const TRIM_KEYS = { left: "trimLeft", right: "trimRight", top: "trimTop", bottom: "trimBottom" } as const

export function StockTable({
  stock,
  onChange,
}: {
  stock: StockSheet[]
  onChange: (s: StockSheet[]) => void
}) {
  const { t } = useT()
  const update = (id: string, patch: Partial<StockSheet>) =>
    onChange(stock.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  const trim = (s: StockSheet, k: keyof StockSheet["trim"], v: string) =>
    update(s.id, { trim: { ...s.trim, [k]: num(v) || 0 } })

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem_auto] border-t border-l sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem_6.5rem]">
        <Header cols={[t("width"), t("height"), t("qty"), ""]} />
        {stock.map((s, i) => (
          <div key={s.id} className={`col-span-full grid grid-cols-subgrid ${s.enabled ? "" : "opacity-50"}`}>
            <Cell label={t("sheetWidth", { n: i + 1 })} value={s.width} onChange={(v) => update(s.id, { width: num(v) })} />
            <Cell label={t("sheetHeight", { n: i + 1 })} value={s.height} onChange={(v) => update(s.id, { height: num(v) })} />
            <Cell label={t("sheetQty", { n: i + 1 })} value={s.qty} onChange={(v) => update(s.id, { qty: num(v) })} />
            <RowTools
              name={t("sheet", { n: i + 1 })}
              enabled={s.enabled}
              onEnabled={(enabled) => update(s.id, { enabled })}
              onRemove={() => onChange(stock.filter((x) => x.id !== s.id))}
            />
            <details className="col-span-full border-b border-r px-2 py-1 text-xs text-muted-foreground">
              <summary className="cursor-pointer">{t("edgeTrim")}</summary>
              <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">
                {(["left", "right", "top", "bottom"] as const).map((k) => (
                  <label key={k} className="flex flex-col gap-0.5">
                    {t(TRIM_KEYS[k])}
                    <input
                      type="number"
                      min={0}
                      aria-label={t("sheetTrim", { n: i + 1, side: t(TRIM_KEYS[k]) })}
                      value={s.trim[k]}
                      onChange={(e) => trim(s, k, e.target.value)}
                      className="h-8 rounded border bg-background px-1 text-base sm:h-7 sm:text-sm text-foreground"
                    />
                  </label>
                ))}
              </div>
            </details>
          </div>
        ))}
      </div>
      <div className="p-2">
        <Button size="sm" variant="outline" onClick={() => onChange([...stock, newStock()])}>
          <Plus /> {t("addSheet")}
        </Button>
      </div>
    </div>
  )
}
