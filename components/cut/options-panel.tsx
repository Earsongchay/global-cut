"use client"

import { defaultPricing } from "@/lib/cut/cost"
import type { Pricing, Settings } from "@/lib/cut/types"
import { useUnit } from "@/lib/cut/unit-provider"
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
  pricing = defaultPricing,
  onPricingChange,
}: {
  settings: Settings
  onChange: (s: Settings) => void
  pricing?: Pricing
  onPricingChange: (p: Pricing) => void
}) {
  const { t } = useT()
  const { unitName, toDisplay, fromDisplay } = useUnit()
  const field = "h-8 w-24 rounded border bg-background px-2 text-right text-base tabular-nums sm:text-sm"
  const numeric = (v: string) => (v === "" ? NaN : Number(v))
  return (
    <div className="flex flex-col gap-3 p-3">
      <label className="flex items-center justify-between gap-3 text-sm">
        {t("kerf", { unit: unitName })}
        <input
          type="number"
          min={0}
          aria-label={t("kerfAria")}
          value={Number.isFinite(settings.kerf) ? toDisplay(settings.kerf) : ""}
          onChange={(e) => onChange({ ...settings, kerf: fromDisplay(numeric(e.target.value)) })}
          className="h-8 w-20 rounded border bg-background px-2 text-right text-base tabular-nums sm:text-sm"
        />
      </label>
      <Switch
        label={t("allowRotation")}
        checked={settings.allowRotation}
        onChange={(allowRotation) => onChange({ ...settings, allowRotation })}
      />
      <fieldset className="flex flex-col gap-3 border-t pt-3">
        <legend className="sr-only">{t("pricing")}</legend>
        <p className="text-xs font-semibold text-muted-foreground">{t("pricing")}</p>
        <label className="flex items-center justify-between gap-3 text-sm">
          {t("currency")}
          <input
            type="text"
            maxLength={4}
            aria-label={t("currency")}
            value={pricing.currency}
            onChange={(e) => onPricingChange({ ...pricing, currency: e.target.value })}
            className={field}
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          {t("cutRate")}
          <input
            type="number"
            min={0}
            inputMode="decimal"
            aria-label={t("cutRate")}
            value={Number.isFinite(pricing.cutRate) ? pricing.cutRate : ""}
            onChange={(e) => onPricingChange({ ...pricing, cutRate: numeric(e.target.value) })}
            className={field}
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          {t("markup")}
          <input
            type="number"
            min={0}
            inputMode="decimal"
            aria-label={t("markup")}
            value={Number.isFinite(pricing.markupPct) ? pricing.markupPct : ""}
            onChange={(e) => onPricingChange({ ...pricing, markupPct: numeric(e.target.value) })}
            className={field}
          />
        </label>
      </fieldset>
    </div>
  )
}
