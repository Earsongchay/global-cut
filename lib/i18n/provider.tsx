"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { en, km, type MessageKey } from "./messages"

export type Lang = "en" | "km"

const STORAGE_KEY = "global-cut:lang"
const dictionaries = { en, km }

type Params = Record<string, string | number>
type I18n = {
  lang: Lang
  setLang: (l: Lang) => void
  /** Translate a key; unknown strings (e.g. worker errors) pass through unchanged. */
  t: (key: MessageKey | (string & {}), params?: Params) => string
}

const I18nContext = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // The app renders client-only (see optimizer-client.tsx), so reading storage here can't mismatch SSR.
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === "en" || saved === "km") return saved
    } catch {}
    return "km"
  })

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {}
  }, [])

  const value = useMemo<I18n>(() => {
    const dict: Record<string, string> = dictionaries[lang]
    return {
      lang,
      setLang,
      t: (key, params) => {
        const text = dict[key] ?? key
        return params ? text.replace(/\{(\w+)\}/g, (m, k) => String(params[k] ?? m)) : text
      },
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useT() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error("useT must be used inside I18nProvider")
  return ctx
}
