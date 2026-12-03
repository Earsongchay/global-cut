"use client"

import { cn } from "@/lib/utils"

const base =
  "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-base sm:text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"

export function NumberField({
  value,
  onChange,
  min = 0,
  label,
  className,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  label: string
  className?: string
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      aria-label={label}
      min={min}
      value={Number.isFinite(value) ? value : ""}
      onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      className={cn(base, "tabular-nums", className)}
    />
  )
}

export function TextField({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder?: string
}) {
  return (
    <input
      type="text"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={base}
    />
  )
}
