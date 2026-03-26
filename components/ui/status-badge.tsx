import { CheckCircle2, Clock, AlertCircle, PauseCircle, Circle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type Status = "pending" | "running" | "paused" | "failed" | "completed"

interface StatusBadgeProps {
  status: Status
  className?: string
  showIcon?: boolean
}

export function StatusBadge({
  status,
  className,
  showIcon = true,
}: StatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case "completed":
        return {
          variant: "default" as const,
          icon: CheckCircle2,
          className: "bg-green-500 text-white hover:bg-green-600",
        }
      case "running":
        return {
          variant: "default" as const,
          icon: Clock,
          className: "bg-blue-500 text-white hover:bg-blue-600",
        }
      case "paused":
        return {
          variant: "secondary" as const,
          icon: PauseCircle,
          className: "",
        }
      case "failed":
        return {
          variant: "destructive" as const,
          icon: AlertCircle,
          className: "",
        }
      case "pending":
      default:
        return {
          variant: "secondary" as const,
          icon: Circle,
          className: "",
        }
    }
  }

  const config = getStatusConfig()
  const Icon = config.icon

  return (
    <Badge
      variant={config.variant}
      className={cn("gap-1.5 font-medium", config.className, className)}
    >
      {showIcon && <Icon className="h-3.5 w-3.5" />}
      <span className="capitalize">{status}</span>
    </Badge>
  )
}
