import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"

export function Section({
  title,
  count,
  icon,
  children,
  defaultOpen = true,
  className = "",
}: {
  title: string
  count?: number
  icon?: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
}) {
  return (
    <details open={defaultOpen} className={`group border-b ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 bg-slate-200 px-3 py-2 text-sm font-semibold select-none [&::-webkit-details-marker]:hidden">
        {icon}
        <span>{title}</span>
        {count !== undefined && <span className="font-normal text-muted-foreground">({count})</span>}
        <ChevronDown className="ml-auto size-4 transition-transform group-not-open:-rotate-90" />
      </summary>
      {children}
    </details>
  )
}
