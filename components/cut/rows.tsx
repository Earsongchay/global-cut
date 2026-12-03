"use client"

import { ArrowLeftRight, Copy, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n/provider"
import { cn } from "@/lib/utils"

const cell =
  "h-8 w-full min-w-0 border-0 border-r border-b bg-transparent px-2 text-base sm:text-sm tabular-nums outline-none focus:bg-sky-50 focus:ring-1 focus:ring-inset focus:ring-ring"

export function Cell({
  value,
  onChange,
  label,
  text,
}: {
  value: number | string
  onChange: (v: string) => void
  label: string
  text?: boolean
}) {
  return (
    <input
      aria-label={label}
      type={text ? "text" : "number"}
      inputMode={text ? undefined : "decimal"}
      min={text ? undefined : 0}
      value={typeof value === "number" && !Number.isFinite(value) ? "" : value}
      onChange={(e) => onChange(e.target.value)}
      className={cell}
    />
  )
}

export const num = (v: string) => (v === "" ? NaN : Number(v))

export function Header({ cols, hideOnMobile }: { cols: string[]; hideOnMobile?: number }) {
  return (
    <div className="grid grid-cols-subgrid col-span-full border-b bg-muted/50 text-xs font-semibold">
      {cols.map((c, i) => (
        <span key={i} className={cn("border-r px-2 py-1.5", i === hideOnMobile && "max-sm:hidden")}>{c}</span>
      ))}
    </div>
  )
}

export function RowTools({
  enabled,
  onEnabled,
  onSwap,
  onDuplicate,
  onRemove,
  name,
  toolsClassName,
}: {
  toolsClassName?: string
  enabled: boolean
  onEnabled: (v: boolean) => void
  onSwap?: () => void
  onDuplicate?: () => void
  onRemove: () => void
  name: string
}) {
  const { t } = useT()
  const btn = "size-8 sm:size-6"
  return (
    <div className={cn("flex items-center gap-0.5 border-b px-1", toolsClassName)}>
      <input
        type="checkbox"
        aria-label={t("include", { name })}
        checked={enabled}
        onChange={(e) => onEnabled(e.target.checked)}
        className="size-4 accent-green-600"
      />
      {onSwap && (
        <Button size="icon" variant="ghost" className={btn} aria-label={t("swap", { name })} onClick={onSwap}>
          <ArrowLeftRight className="size-3.5" />
        </Button>
      )}
      {onDuplicate && (
        <Button size="icon" variant="ghost" className={btn} aria-label={t("duplicate", { name })} onClick={onDuplicate}>
          <Copy className="size-3.5" />
        </Button>
      )}
      <Button size="icon" variant="ghost" className={cn(btn, "text-destructive")} aria-label={t("remove", { name })} onClick={onRemove}>
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  )
}
