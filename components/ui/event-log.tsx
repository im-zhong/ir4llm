"use client"

import * as React from "react"
import { Search, Filter } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export type EventType = "info" | "success" | "warning" | "error" | "step"

export interface LogEvent {
  id: string
  type: EventType
  timestamp: Date
  message: string
  details?: string
  step?: number
}

interface EventLogProps {
  events: LogEvent[]
  loading?: boolean
  className?: string
  maxHeight?: string
}

export function EventLog({
  events,
  loading = false,
  className,
  maxHeight = "400px",
}: EventLogProps) {
  const [filter, setFilter] = React.useState<EventType | "all">("all")
  const [search, setSearch] = React.useState("")

  const getEventConfig = (type: EventType) => {
    switch (type) {
      case "success":
        return {
          icon: "✓",
          badgeClassName: "bg-green-500 text-white",
          textClassName: "text-green-700 dark:text-green-400",
        }
      case "warning":
        return {
          icon: "⚠",
          badgeClassName: "bg-yellow-500 text-white",
          textClassName: "text-yellow-700 dark:text-yellow-400",
        }
      case "error":
        return {
          icon: "✕",
          badgeClassName: "bg-red-500 text-white",
          textClassName: "text-red-700 dark:text-red-400",
        }
      case "step":
        return {
          icon: "→",
          badgeClassName: "bg-blue-500 text-white",
          textClassName: "text-blue-700 dark:text-blue-400",
        }
      case "info":
      default:
        return {
          icon: "ℹ",
          badgeClassName: "bg-gray-500 text-white",
          textClassName: "text-gray-700 dark:text-gray-400",
        }
    }
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date)
  }

  const filteredEvents = events.filter((event) => {
    const matchesFilter = filter === "all" || event.type === filter
    const matchesSearch =
      search === "" ||
      event.message.toLowerCase().includes(search.toLowerCase()) ||
      (event.details?.toLowerCase().includes(search.toLowerCase()) ?? false)
    return matchesFilter && matchesSearch
  })

  if (loading) {
    return (
      <div className={cn("space-y-2 p-4", className)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="h-6 w-6 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex gap-2 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filter} onValueChange={(value) => setFilter(value as EventType | "all")}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="step">Steps</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <ScrollArea className={cn("flex-1", maxHeight)} style={{ maxHeight }}>
        <div className="p-4 space-y-3">
          {filteredEvents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No events match your criteria
            </div>
          ) : (
            filteredEvents.map((event, index) => {
              const config = getEventConfig(event.type)
              return (
                <div key={event.id} className="flex gap-3 relative">
                  {/* Timeline line */}
                  {index !== filteredEvents.length - 1 && (
                    <div className="absolute left-3 top-6 bottom-0 w-px bg-border" />
                  )}

                  {/* Icon */}
                  <div
                    className={cn(
                      "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium z-10",
                      config.badgeClassName
                    )}
                  >
                    {config.icon}
                  </div>

                  {/* Content */}
                  <Card className="flex-1">
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs">
                              {event.type}
                            </Badge>
                            {event.step !== undefined && (
                              <span className="text-xs font-medium text-muted-foreground">
                                Step {event.step}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {formatDate(event.timestamp)}
                            </span>
                          </div>
                          <p className="text-sm font-medium">{event.message}</p>
                          {event.details && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {event.details}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )
            })
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
