"use client"

import { createContext, useCallback, useContext, useMemo, useState } from "react"
import { useT } from "@/lib/i18n/provider"
import type { MessageKey } from "@/lib/i18n/messages"
import { fmtLen, fromMm, isUnit, toMm, type Unit } from "./units"

const STORAGE_KEY = "global-cut:unit"

const UNIT_KEYS: Record<Unit, MessageKey> = { m: "unitM", cm: "unitCm", mm: "unitMm", in: "unitIn" }

type UnitContext = {
  unit: Unit
  setUnit: (u: Unit) => void
  /** Translated unit name: the short symbol in English, the full word in Khmer. */
  label: (u: Unit) => string
  /** `label` of the current unit. */
  unitName: string
  /** mm → text for display, in the chosen unit. */
  fmt: (mm: number) => string
  /** mm → number for an input field. */
  toDisplay: (mm: number) => number
  /** number typed into an input field → mm. */
  fromDisplay: (value: number) => number
}

const Ctx = createContext<UnitContext | null>(null)

export function UnitProvider({ children }: { children: React.ReactNode }) {
  const { t } = useT()
  // The app renders client-only (see optimizer-client.tsx), so reading storage here can't mismatch SSR.
  const [unit, setUnitState] = useState<Unit>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (isUnit(saved)) return saved
    } catch {}
    return "m"
  })

  const setUnit = useCallback((u: Unit) => {
    setUnitState(u)
    try {
      localStorage.setItem(STORAGE_KEY, u)
    } catch {}
  }, [])

  const value = useMemo<UnitContext>(
    () => ({
      unit,
      setUnit,
      label: (u) => t(UNIT_KEYS[u]),
      unitName: t(UNIT_KEYS[unit]),
      fmt: (mm) => fmtLen(mm, unit),
      toDisplay: (mm) => fromMm(mm, unit),
      fromDisplay: (v) => toMm(v, unit),
    }),
    [unit, setUnit, t]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useUnit() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useUnit must be used inside UnitProvider")
  return ctx
}
