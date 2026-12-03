"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch as SwitchUI } from "@/components/ui/switch"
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
    <Label className="justify-between gap-3 text-sm font-normal">
      {label}
      <SwitchUI checked={checked} onCheckedChange={onChange} />
    </Label>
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
  const field = "w-24 text-right tabular-nums"
  const numeric = (v: string) => (v === "" ? NaN : Number(v))
  return (
    <div className="flex flex-col gap-3 p-3">
      <Label className="justify-between gap-3 text-sm font-normal">
        {t("kerf", { unit: unitName })}
        <Input
          type="number"
          min={0}
          aria-label={t("kerfAria")}
          value={Number.isFinite(settings.kerf) ? toDisplay(settings.kerf) : ""}
          onChange={(e) => onChange({ ...settings, kerf: fromDisplay(numeric(e.target.value)) })}
          className="w-20 text-right tabular-nums"
        />
      </Label>
      <Switch
        label={t("allowRotation")}
        checked={settings.allowRotation}
        onChange={(allowRotation) => onChange({ ...settings, allowRotation })}
      />
      <fieldset className="flex flex-col gap-3 border-t pt-3">
        <legend className="sr-only">{t("pricing")}</legend>
        <p className="text-xs font-semibold text-muted-foreground">{t("pricing")}</p>
        <Label className="justify-between gap-3 text-sm font-normal">
          {t("currency")}
          <Input
            type="text"
            maxLength={4}
            aria-label={t("currency")}
            value={pricing.currency}
            onChange={(e) => onPricingChange({ ...pricing, currency: e.target.value })}
            className={field}
          />
        </Label>
        <Label className="justify-between gap-3 text-sm font-normal">
          {t("cutRate")}
          <Input
            type="number"
            min={0}
            inputMode="decimal"
            aria-label={t("cutRate")}
            value={Number.isFinite(pricing.cutRate) ? pricing.cutRate : ""}
            onChange={(e) => onPricingChange({ ...pricing, cutRate: numeric(e.target.value) })}
            className={field}
          />
        </Label>
        <Label className="justify-between gap-3 text-sm font-normal">
          {t("markup")}
          <Input
            type="number"
            min={0}
            inputMode="decimal"
            aria-label={t("markup")}
            value={Number.isFinite(pricing.markupPct) ? pricing.markupPct : ""}
            onChange={(e) => onPricingChange({ ...pricing, markupPct: numeric(e.target.value) })}
            className={field}
          />
        </Label>
      </fieldset>
    </div>
  )
}
