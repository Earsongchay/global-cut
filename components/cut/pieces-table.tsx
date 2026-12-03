"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { newId, newPiece } from "@/lib/cut/storage"
import type { Piece } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"
import { Cell, Header, RowTools, num } from "./rows"

export function PiecesTable({
  pieces,
  onChange,
}: {
  pieces: Piece[]
  onChange: (p: Piece[]) => void
}) {
  const { t } = useT()
  const { unitName, toDisplay, fromDisplay } = useUnit()
  const update = (id: string, patch: Partial<Piece>) =>
    onChange(pieces.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const duplicate = (p: Piece) => {
    const i = pieces.indexOf(p)
    onChange([...pieces.slice(0, i + 1), { ...p, id: newId() }, ...pieces.slice(i + 1)])
  }

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem_auto] border-t border-l sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem_minmax(0,0.8fr)_6.5rem]">
        <Header cols={[`${t("width")} (${unitName})`, `${t("height")} (${unitName})`, t("qty"), t("label"), ""]} hideOnMobile={3} />
        {pieces.map((p, i) => (
          <div key={p.id} className={`col-span-full grid grid-cols-subgrid ${p.enabled ? "" : "opacity-50"}`}>
            <Cell label={t("pieceWidth", { n: i + 1 })} value={toDisplay(p.width)} onChange={(v) => update(p.id, { width: fromDisplay(num(v)) })} />
            <Cell label={t("pieceHeight", { n: i + 1 })} value={toDisplay(p.height)} onChange={(v) => update(p.id, { height: fromDisplay(num(v)) })} />
            <Cell label={t("pieceQty", { n: i + 1 })} value={p.qty} onChange={(v) => update(p.id, { qty: num(v) })} />
            <div className="max-sm:order-last max-sm:col-span-full sm:contents">
              <Cell text label={t("pieceLabel", { n: i + 1 })} value={p.label} onChange={(label) => update(p.id, { label })} />
            </div>
            <RowTools
              toolsClassName="max-sm:order-none"
              name={t("piece", { n: i + 1 })}
              enabled={p.enabled}
              onEnabled={(enabled) => update(p.id, { enabled })}
              onSwap={() => update(p.id, { width: p.height, height: p.width })}
              onDuplicate={() => duplicate(p)}
              onRemove={() => onChange(pieces.filter((x) => x.id !== p.id))}
            />
          </div>
        ))}
      </div>
      <div className="p-2">
        <Button size="sm" variant="outline" onClick={() => onChange([...pieces, newPiece({ label: "" })])}>
          <Plus /> {t("addPanel")}
        </Button>
      </div>
    </div>
  )
}
