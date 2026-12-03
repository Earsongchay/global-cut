"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { newGroup, newId, newPiece } from "@/lib/cut/storage"
import type { Group, Piece } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
import { useT } from "@/lib/i18n/provider"
import { NumberField } from "./fields"
import { Cell, Header, RowTools, num } from "./rows"

type Value = { pieces: Piece[]; groups: Group[] }

export function PiecesTable({
  pieces,
  groups,
  onChange,
}: {
  pieces: Piece[]
  groups: Group[]
  onChange: (v: Value) => void
}) {
  const { t } = useT()
  const known = new Set(groups.map((g) => g.id))
  const ungrouped = pieces.filter((p) => !p.groupId || !known.has(p.groupId))
  const setPieces = (next: Piece[]) => onChange({ pieces: next, groups })
  const updateGroup = (id: string, patch: Partial<Group>) =>
    onChange({ pieces, groups: groups.map((g) => (g.id === id ? { ...g, ...patch } : g)) })
  const duplicateGroup = (g: Group) => {
    const copy = newGroup({ ...g, id: newId(), name: `${g.name} (2)` })
    const clones = pieces.filter((p) => p.groupId === g.id).map((p) => ({ ...p, id: newId(), groupId: copy.id }))
    const i = groups.indexOf(g)
    onChange({
      pieces: [...pieces, ...clones],
      groups: [...groups.slice(0, i + 1), copy, ...groups.slice(i + 1)],
    })
  }
  const removeGroup = (g: Group) =>
    onChange({ pieces: pieces.filter((p) => p.groupId !== g.id), groups: groups.filter((x) => x.id !== g.id) })
  const addGroup = () => {
    const g = newGroup({ name: t("newGroupName", { n: groups.length + 1 }) })
    onChange({ pieces: [...pieces, newPiece({ label: "", groupId: g.id })], groups: [...groups, g] })
  }

  return (
    <div>
      {(ungrouped.length > 0 || groups.length === 0) && (
        <div>
          {groups.length > 0 && <p className="border-t bg-muted/30 px-3 py-1 text-xs font-semibold text-muted-foreground">{t("ungrouped")}</p>}
          <PieceGrid all={pieces} rows={ungrouped} onChange={setPieces} />
          <div className="p-2">
            <Button size="sm" variant="outline" onClick={() => setPieces([...pieces, newPiece({ label: "" })])}>
              <Plus /> {t("addPanel")}
            </Button>
          </div>
        </div>
      )}
      {groups.map((g, gi) => (
        <div key={g.id} className={`border-t ${g.enabled ? "" : "opacity-60"}`}>
          <div className="flex items-center gap-2 bg-muted/50 px-2 py-1">
            <Input
              aria-label={t("groupName", { n: gi + 1 })}
              value={g.name}
              onChange={(e) => updateGroup(g.id, { name: e.target.value })}
              className="min-w-0 flex-1 font-semibold"
            />
            <span aria-hidden>×</span>
            <NumberField
              label={t("groupQty", { n: gi + 1 })}
              value={g.qty}
              min={1}
              onChange={(qty) => updateGroup(g.id, { qty })}
              className="w-16"
            />
            <RowTools
              toolsClassName="border-b-0"
              name={t("group", { n: gi + 1 })}
              enabled={g.enabled}
              onEnabled={(enabled) => updateGroup(g.id, { enabled })}
              onDuplicate={() => duplicateGroup(g)}
              onRemove={() => removeGroup(g)}
            />
          </div>
          <PieceGrid all={pieces} rows={pieces.filter((p) => p.groupId === g.id)} onChange={setPieces} />
          <div className="p-2">
            <Button size="sm" variant="outline" onClick={() => setPieces([...pieces, newPiece({ label: "", groupId: g.id })])}>
              <Plus /> {t("addPanel")}
            </Button>
          </div>
        </div>
      ))}
      <div className="border-t p-2">
        <Button size="sm" variant="secondary" onClick={addGroup}>
          <Plus /> {t("addGroup")}
        </Button>
      </div>
    </div>
  )
}

/** `all` is the full list (edited and numbered globally); `rows` is the subset shown here. */
function PieceGrid({ all, rows, onChange }: { all: Piece[]; rows: Piece[]; onChange: (p: Piece[]) => void }) {
  const { t } = useT()
  const { unitName, toDisplay, fromDisplay } = useUnit()
  const update = (id: string, patch: Partial<Piece>) =>
    onChange(all.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const duplicate = (p: Piece) => {
    const i = all.indexOf(p)
    onChange([...all.slice(0, i + 1), { ...p, id: newId() }, ...all.slice(i + 1)])
  }
  if (rows.length === 0) return null

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem_auto] border-t border-l sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3.5rem_minmax(0,0.8fr)_6.5rem]">
      <Header cols={[`${t("width")} (${unitName})`, `${t("height")} (${unitName})`, t("qty"), t("label"), ""]} hideOnMobile={3} />
      {rows.map((p) => {
        const n = all.indexOf(p) + 1
        return (
          <div key={p.id} className={`col-span-full grid grid-cols-subgrid ${p.enabled ? "" : "opacity-50"}`}>
            <Cell label={t("pieceWidth", { n })} value={toDisplay(p.width)} onChange={(v) => update(p.id, { width: fromDisplay(num(v)) })} />
            <Cell label={t("pieceHeight", { n })} value={toDisplay(p.height)} onChange={(v) => update(p.id, { height: fromDisplay(num(v)) })} />
            <Cell label={t("pieceQty", { n })} value={p.qty} onChange={(v) => update(p.id, { qty: num(v) })} />
            <div className="max-sm:order-last max-sm:col-span-full sm:contents">
              <Cell text label={t("pieceLabel", { n })} value={p.label} onChange={(label) => update(p.id, { label })} />
            </div>
            <RowTools
              toolsClassName="max-sm:order-none"
              name={t("piece", { n })}
              enabled={p.enabled}
              onEnabled={(enabled) => update(p.id, { enabled })}
              onSwap={() => update(p.id, { width: p.height, height: p.width })}
              onDuplicate={() => duplicate(p)}
              onRemove={() => onChange(all.filter((x) => x.id !== p.id))}
            />
          </div>
        )
      })}
    </div>
  )
}
