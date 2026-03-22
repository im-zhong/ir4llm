/**
 * Pipeline visualization page.
 */

"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/StatusBadge"
import { EventLog } from "@/components/EventLog"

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

export default function PipelinePage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = use(params)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [taskState, setTaskState] = useState<TaskState | null>(null)
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)

  const fetchPlan = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("API Error:", response.status, errorText)
        setLoading(false)
        return
      }

      const data = await response.json()
      console.log("Plan data:", data.plan)

      setPlan(data.plan)
      setTaskState(data.task_state)
      setLoading(false)
    } catch (error) {
      console.error("Error fetching plan:", error)
      setLoading(false)
    }
  }

  const fetchEvents = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/events?limit=50`)
      const data = await response.json()
      setEvents(data.events)
    } catch (error) {
      console.error("Error fetching events:", error)
    }
  }

  const handleRunTask = async () => {
    setRunning(true)
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: "POST",
      })
      await Promise.all([fetchPlan(), fetchEvents()])
    } catch (error) {
      console.error("Error running task:", error)
      alert("Failed to run task")
    } finally {
      setRunning(false)
    }
  }

  useEffect(() => {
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

  const getStepStatus = (stepId: string): "pending" | "running" | "success" | "failed" | "skipped" => {
    // Check events to determine step status
    const startedEvent = events.find(e => e.step_id === stepId && e.type === "STEP_STARTED")
    const completedEvent = events.find(e => e.step_id === stepId && e.type === "STEP_COMPLETED")
    const failedEvent = events.find(e => e.step_id === stepId && e.type === "STEP_FAILED")

    if (failedEvent) return "failed"
    if (completedEvent) return "success"
    if (startedEvent) return "running"
    return "pending"
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Pipeline</h1>
              <p className="text-sm text-gray-600">Task ID: {taskId}</p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => window.location.href = "/dashboard"}>
                Back to Dashboard
              </Button>
              {taskState?.status === "pending" && (
                <Button onClick={handleRunTask} disabled={running}>
                  {running ? "Running..." : "Run Task"}
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pipeline Visualization */}
          <div>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Execution Plan</CardTitle>
                  {taskState && <StatusBadge status={taskState.status as any} />}
                </div>
              </CardHeader>
              <CardContent>
                {plan && plan.steps.length > 0 ? (
                  <div className="space-y-4">
                    {plan.steps.map((step, index) => {
                      const stepStatus = getStepStatus(step.id)
                      const isActive = taskState?.current_step === step.id

                      return (
                        <div
                          key={step.id}
                          className={`border rounded-lg p-4 transition-all ${
                            isActive ? "border-blue-500 bg-blue-50" : "border-gray-200"
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-mono text-gray-500">
                                {step.id}
                              </span>
                              <StatusBadge status={stepStatus as any} />
                            </div>
                            <span className="text-sm font-semibold">{step.op}</span>
                          </div>

                          <div className="text-sm text-gray-600 mb-2">
                            <pre className="text-xs bg-gray-50 p-2 rounded">
                              {JSON.stringify(step.args, null, 2)}
                            </pre>
                          </div>

                          {index < plan.steps.length - 1 && (
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span>
                                On success: {step.on_success || "none"}
                              </span>
                              <span>
                                On failure: {step.on_failure || "none"}
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500">No plan available</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Event Log */}
          <div>
            <EventLog events={events} />
          </div>
        </div>
      </main>
    </div>
  )
}
