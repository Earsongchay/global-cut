"use client"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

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
    <Input
      type="number"
      inputMode="decimal"
      aria-label={label}
      min={min}
      value={Number.isFinite(value) ? value : ""}
      onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      className={cn("tabular-nums", className)}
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
    <Input
      type="text"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
