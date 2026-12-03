"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { newStock } from "@/lib/cut/storage"
import type { StockSheet } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"
import { NumberField } from "./fields"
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
  const { unitName, toDisplay, fromDisplay } = useUnit()
  const update = (id: string, patch: Partial<StockSheet>) =>
    onChange(stock.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  const trim = (s: StockSheet, k: keyof StockSheet["trim"], v: string) =>
    update(s.id, { trim: { ...s.trim, [k]: fromDisplay(num(v)) || 0 } })

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem_auto] border-t border-l sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem_6.5rem]">
        <Header cols={[`${t("width")} (${unitName})`, `${t("height")} (${unitName})`, t("qty"), ""]} />
        {stock.map((s, i) => (
          <div key={s.id} className={`col-span-full grid grid-cols-subgrid ${s.enabled ? "" : "opacity-50"}`}>
            <Cell label={t("sheetWidth", { n: i + 1 })} value={toDisplay(s.width)} onChange={(v) => update(s.id, { width: fromDisplay(num(v)) })} />
            <Cell label={t("sheetHeight", { n: i + 1 })} value={toDisplay(s.height)} onChange={(v) => update(s.id, { height: fromDisplay(num(v)) })} />
            <Cell label={t("sheetQty", { n: i + 1 })} value={s.qty} onChange={(v) => update(s.id, { qty: num(v) })} />
            <RowTools
              name={t("sheet", { n: i + 1 })}
              enabled={s.enabled}
              onEnabled={(enabled) => update(s.id, { enabled })}
              onRemove={() => onChange(stock.filter((x) => x.id !== s.id))}
            />
            <Label className="col-span-full justify-between gap-2 border-b border-r px-2 py-1 text-xs font-normal text-muted-foreground">
              {t("pricePerSheet")}
              <NumberField
                label={t("sheetPrice", { n: i + 1 })}
                value={s.price ?? 0}
                onChange={(price) => update(s.id, { price })}
                className="w-28 text-foreground"
              />
            </Label>
            <Collapsible className="col-span-full border-b border-r px-2 py-1 text-xs text-muted-foreground">
              <CollapsibleTrigger className="cursor-pointer">{t("edgeTrim", { unit: unitName })}</CollapsibleTrigger>
              <CollapsibleContent className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">
                {(["left", "right", "top", "bottom"] as const).map((k) => (
                  <Label key={k} className="flex-col items-start gap-0.5 text-xs font-normal">
                    {t(TRIM_KEYS[k])}
                    <Input
                      type="number"
                      min={0}
                      aria-label={t("sheetTrim", { n: i + 1, side: t(TRIM_KEYS[k]) })}
                      value={toDisplay(s.trim[k])}
                      onChange={(e) => trim(s, k, e.target.value)}
                      className="px-1 text-foreground"
                    />
                  </Label>
                ))}
              </CollapsibleContent>
            </Collapsible>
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
