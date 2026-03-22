/**
 * EventLog component for displaying execution events.
 */

"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface Event {
  event_id: string
  task_id: string
  step_id?: string | null
  type: string
  payload: Record<string, any>
  timestamp: string
}

export interface EventLogProps {
  events: Event[]
}

export function EventLog({ events }: EventLogProps) {
  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      TASK_CREATED: "default",
      PLAN_COMPILED: "default",
      STEP_STARTED: "warning",
      STEP_COMPLETED: "success",
      STEP_FAILED: "error",
      CHECKPOINT_CREATED: "default",
      TASK_PAUSED: "warning",
      TASK_RESUMED: "default",
      TASK_COMPLETED: "success",
      TASK_FINAL_STATE: "default",
    }
    return colors[type] || "default"
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Event Log ({events.length} events)</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="summary">
          <TabsList>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="detailed">Detailed</TabsTrigger>
          </TabsList>

          <TabsContent value="summary">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {events.length === 0 ? (
                <p className="text-sm text-gray-500">No events yet</p>
              ) : (
                events.map((event) => (
                  <div
                    key={event.event_id}
                    className="flex items-center gap-3 text-sm p-2 rounded hover:bg-gray-50"
                  >
                    <Badge variant={getEventTypeColor(event.type) as any}>
                      {event.type}
                    </Badge>
                    <span className="text-gray-500">
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </span>
                    {event.step_id && (
                      <span className="text-gray-600">{event.step_id}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="detailed">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {events.length === 0 ? (
                <p className="text-sm text-gray-500">No events yet</p>
              ) : (
                events.map((event) => (
                  <div
                    key={event.event_id}
                    className="border rounded p-3 text-sm"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={getEventTypeColor(event.type) as any}>
                        {event.type}
                      </Badge>
                      <span className="text-gray-500">
                        {new Date(event.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {event.step_id && (
                      <p className="text-gray-600 mb-1">
                        Step: {event.step_id}
                      </p>
                    )}
                    <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                      {JSON.stringify(event.payload, null, 2)}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
