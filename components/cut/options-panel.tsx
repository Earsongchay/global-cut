"use client"

import type { Settings } from "@/lib/cut/types"
import { useT } from "@/lib/i18n/provider"

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-300 transition-colors checked:bg-green-600 relative before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:before:translate-x-4"
      />
    </label>
  )
}

export function OptionsPanel({
  settings,
  onChange,
}: {
  settings: Settings
  onChange: (s: Settings) => void
}) {
  const { t } = useT()
  return (
    <div className="flex flex-col gap-3 p-3">
      <label className="flex items-center justify-between gap-3 text-sm">
        {t("kerf")}
        <input
          type="number"
          min={0}
          aria-label={t("kerfAria")}
          value={Number.isFinite(settings.kerf) ? settings.kerf : ""}
          onChange={(e) => onChange({ ...settings, kerf: e.target.value === "" ? NaN : Number(e.target.value) })}
          className="h-8 w-20 rounded border bg-background px-2 text-right text-base tabular-nums sm:text-sm"
        />
      </label>
      <Switch
        label={t("allowRotation")}
        checked={settings.allowRotation}
        onChange={(allowRotation) => onChange({ ...settings, allowRotation })}
      />
    </div>
  )
}
