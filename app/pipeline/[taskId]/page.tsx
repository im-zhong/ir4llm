"use client"

import * as React from "react"
import { use } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"
import { EventLog, type LogEvent } from "@/components/ui/event-log"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowLeft,
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  Circle,
  AlertTriangle,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface PlanStep {
  id: string
  op: string
  args: Record<string, any>
  on_success?: string | null
  on_failure?: string | null
}

export interface Plan {
  task_id: string
  steps: PlanStep[]
  created_at: string
}

export interface TaskState {
  task_id: string
  status: string
  current_step?: string | null
  created_at: string
  updated_at: string
}

export interface Event {
  event_id: string
  task_id: string
  step_id?: string | null
  type: string
  payload: Record<string, any>
  timestamp: string
}

export default function PipelinePage({
  params,
}: {
  params: Promise<{ taskId: string }>
}) {
  const { taskId } = use(params)
  const [plan, setPlan] = React.useState<Plan | null>(null)
  const [taskState, setTaskState] = React.useState<TaskState | null>(null)
  const [events, setEvents] = React.useState<LogEvent[]>([])
  const [loading, setLoading] = React.useState(true)
  const [running, setRunning] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const fetchPlan = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("API Error:", response.status, errorText)
        setError(`Failed to fetch plan: ${response.status}`)
        setLoading(false)
        return
      }

      const data = await response.json()
      setPlan(data.plan)
      setTaskState(data.task_state)
      setError(null)
    } catch (error) {
      console.error("Error fetching plan:", error)
      setError("Failed to fetch plan. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const fetchEvents = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/events?limit=50`)
      const data = await response.json()

      // Convert events to LogEvent format
      const logEvents: LogEvent[] = data.events.map((e: Event) => ({
        id: e.event_id,
        type: mapEventType(e.type),
        timestamp: new Date(e.timestamp),
        message: getEventMessage(e),
        details: JSON.stringify(e.payload),
        step: getStepIndex(e.step_id, plan?.steps),
      }))

      setEvents(logEvents)
    } catch (error) {
      console.error("Error fetching events:", error)
    }
  }

  const handleRunTask = async () => {
    setError(null)
    setRunning(true)
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: "POST",
      })
      await Promise.all([fetchPlan(), fetchEvents()])
    } catch (error) {
      console.error("Error running task:", error)
      setError("Failed to run task. Please try again.")
    } finally {
      setRunning(false)
    }
  }

  const mapEventType = (type: string): LogEvent["type"] => {
    switch (type) {
      case "STEP_STARTED":
        return "step"
      case "STEP_COMPLETED":
        return "success"
      case "STEP_FAILED":
        return "error"
      case "TASK_COMPLETED":
        return "success"
      case "TASK_FAILED":
        return "error"
      default:
        return "info"
    }
  }

  const getEventMessage = (event: Event): string => {
    const type = event.type
    const payload = event.payload
    const stepId = payload?.step_id || event.step_id

    switch (type) {
      case "STEP_STARTED":
        return `Step ${stepId} started`
      case "STEP_COMPLETED":
        return `Step ${stepId} completed`
      case "STEP_FAILED":
        return `Step ${stepId} failed`
      case "TASK_COMPLETED":
        return "Task completed successfully"
      case "TASK_FAILED":
        return `Task failed: ${payload.error || "Unknown error"}`
      default:
        return type
    }
  }

  const getStepIndex = (stepId: string | null | undefined, steps?: PlanStep[]): number | undefined => {
    if (!stepId || !steps) return undefined
    return steps.findIndex((s) => s.id === stepId) + 1
  }

  const getStepStatus = (stepId: string): "pending" | "running" | "success" | "failed" => {
    const startedEvent = events.find(
      (e) => e.details?.step_id === stepId && e.type === "step"
    )
    const completedEvent = events.find(
      (e) => e.details?.step_id === stepId && e.type === "success"
    )
    const failedEvent = events.find(
      (e) => e.details?.step_id === stepId && e.type === "error"
    )

    if (failedEvent) return "failed"
    if (completedEvent) return "success"
    if (startedEvent) return "running"
    return "pending"
  }

  const getStepIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "running":
        return <Clock className="h-4 w-4 text-blue-500 animate-spin" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  // Calculate progress
  const completedSteps = plan?.steps.filter(
    (step) => getStepStatus(step.id) === "success"
  ).length || 0
  const totalSteps = plan?.steps.length || 1
  const progress = (completedSteps / totalSteps) * 100

  React.useEffect(() => {
    fetchPlan()
    fetchEvents()

    // Auto-refresh if running
    const interval = setInterval(async () => {
      await fetchPlan()
      if (taskState?.status === "running") {
        await fetchEvents()
      }
    }, 2000)
    return () => clearInterval(interval)
  }, [taskId])

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Header */}
      <header className="border-b bg-background/50 backdrop-blur-sm px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="font-semibold text-lg">Pipeline</h1>
              <p className="text-sm text-muted-foreground">Task: {taskId}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline">
              <StatusBadge status={(taskState?.status as any) || "pending"} />
            </Badge>
            {taskState?.status === "pending" && (
              <Button onClick={handleRunTask} disabled={running} size="sm">
                <Play className="mr-2 h-4 w-4" />
                {running ? "Running..." : "Run Task"}
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Progress bar */}
      {taskState?.status === "running" && (
        <div className="border-b bg-background/50">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Execution Progress</span>
                  <span className="text-sm text-muted-foreground">
                    {completedSteps} / {totalSteps} steps
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {error && (
        <div className="border-b bg-background/50">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        <Tabs defaultValue="plan" className="h-full flex flex-col">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          {/* Plan Tab */}
          <TabsContent value="plan" className="flex-1 mt-6">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex gap-4 p-4 border rounded-lg">
                    <Skeleton className="h-4 w-4 flex-shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-1/4" />
                      <Skeleton className="h-4 w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : plan && plan.steps.length > 0 ? (
              <ScrollArea className="h-full pr-4">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[80px]">ID</TableHead>
                        <TableHead className="w-[100px]">Status</TableHead>
                        <TableHead>Operation</TableHead>
                        <TableHead>Arguments</TableHead>
                        <TableHead>Next Steps</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plan.steps.map((step) => {
                        const stepStatus = getStepStatus(step.id)
                        const isActive = taskState?.current_step === step.id

                        return (
                          <TableRow
                            key={step.id}
                            className={cn(
                              isActive && "bg-primary/5 border-primary"
                            )}
                          >
                            <TableCell className="font-mono text-sm">
                              {step.id}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {getStepIcon(stepStatus)}
                                <StatusBadge status={stepStatus} />
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">{step.op}</TableCell>
                            <TableCell>
                              <pre className="text-xs bg-muted p-2 rounded max-w-xs overflow-x-auto">
                                {JSON.stringify(step.args, null, 2)}
                              </pre>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1 text-xs text-muted-foreground">
                                <div className="flex items-center gap-2">
                                  <CheckCircle2 className="h-3 w-3 text-green-500" />
                                  <span>{step.on_success || "none"}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <XCircle className="h-3 w-3 text-red-500" />
                                  <span>{step.on_failure || "none"}</span>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </ScrollArea>
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">
                      No plan available
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Run the task to generate an execution plan
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events" className="flex-1 mt-6">
            <EventLog events={events} loading={loading} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
