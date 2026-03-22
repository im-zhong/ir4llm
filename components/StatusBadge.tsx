/**
 * StatusBadge component for displaying task status.
 */

"use client"

import { Badge } from "@/components/ui/badge"

export interface StatusBadgeProps {
  status: "pending" | "running" | "paused" | "failed" | "completed"
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const variant = {
    pending: "default",
    running: "warning",
    paused: "default",
    failed: "error",
    completed: "success",
  }[status] as "default" | "success" | "warning" | "error"

  return <Badge variant={variant}>{status.toUpperCase()}</Badge>
}
