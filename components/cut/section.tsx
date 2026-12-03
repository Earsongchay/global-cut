import { ChevronDown } from "lucide-react"
import type { ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { cn } from "@/lib/utils"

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
    <Collapsible defaultOpen={defaultOpen} className={cn("group border-b", className)}>
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-2 bg-muted px-3 py-2 text-left text-sm font-semibold select-none">
        {icon}
        <span>{title}</span>
        {count !== undefined && <Badge variant="secondary">{count}</Badge>}
        <ChevronDown className="ml-auto size-4 transition-transform -rotate-90 group-data-[open]:rotate-0" />
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  )
}
