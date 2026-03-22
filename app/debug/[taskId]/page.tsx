/**
 * Debug/Inspection page.
 */

"use client"

import { useEffect, useState, use } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/StatusBadge"
import { EventLog } from "@/components/EventLog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface Task {
  task_id: string
  user_input: string
  constraints: Record<string, any>
  created_at: string
}

export interface TaskState {
  task_id: string
  status: string
  current_step?: string | null
  created_at: string
  updated_at: string
}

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

export interface Checkpoint {
  checkpoint_id: string
  task_id: string
  step_id: string
  created_at: string
}

export interface Event {
  event_id: string
  task_id: string
  step_id?: string | null
  type: string
  payload: Record<string, any>
  timestamp: string
}

export default function DebugPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = use(params)
  const [task, setTask] = useState<Task | null>(null)
  const [taskState, setTaskState] = useState<TaskState | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/inspect`)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("API Error:", response.status, errorText)
        setLoading(false)
        return
      }

      const data = await response.json()
      console.log("Inspect data:", { plan: data.plan, taskState: data.task_state })

      setTask(data.task)
      setTaskState(data.task_state)
      setPlan(data.plan)
      setCheckpoints(data.checkpoints)
      setEvents(data.events)
      setLoading(false)
    } catch (error) {
      console.error("Error fetching inspection data:", error)
      setLoading(false)
    }
  }

  const handleResume = async (checkpointId?: string) => {
    try {
      await fetch(`/api/tasks/${taskId}/resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkpoint_id: checkpointId }),
      })

      // Redirect to pipeline page
      window.location.href = `/pipeline/${taskId}`
    } catch (error) {
      console.error("Error resuming task:", error)
      alert("Failed to resume task")
    }
  }

  useEffect(() => {
    fetchData()

    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchData, 5000)
    return () => clearInterval(interval)
  }, [taskId])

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
              <h1 className="text-2xl font-bold">Task Inspection</h1>
              <p className="text-sm text-gray-600">Task ID: {taskId}</p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => window.location.href = "/dashboard"}>
                Back to Dashboard
              </Button>
              <Button variant="outline" onClick={() => window.location.href = `/pipeline/${taskId}`}>
                View Pipeline
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="plan">Plan</TabsTrigger>
            <TabsTrigger value="checkpoints">Checkpoints</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Task Information */}
            {task && (
              <Card>
                <CardHeader>
                  <CardTitle>Task Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Task ID</label>
                    <p className="text-sm">{task.task_id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">User Input</label>
                    <p className="text-sm whitespace-pre-wrap">{task.user_input}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Constraints</label>
                    <pre className="text-xs bg-gray-50 p-2 rounded">
                      {JSON.stringify(task.constraints, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Created At</label>
                    <p className="text-sm">
                      {new Date(task.created_at).toLocaleString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Task State */}
            {taskState && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Task State</CardTitle>
                    <StatusBadge status={taskState.status as any} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Status</label>
                    <p className="text-sm">{taskState.status}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Current Step</label>
                    <p className="text-sm">{taskState.current_step || "None"}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Updated At</label>
                    <p className="text-sm">
                      {new Date(taskState.updated_at).toLocaleString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="plan">
            {plan ? (
              <Card>
                <CardHeader>
                  <CardTitle>Execution Plan</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {plan.steps.map((step) => (
                      <div key={step.id} className="border rounded p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-sm">{step.id}</span>
                          <span className="font-semibold">{step.op}</span>
                        </div>
                        <pre className="text-xs bg-gray-50 p-2 rounded">
                          {JSON.stringify(step.args, null, 2)}
                        </pre>
                        {step.on_success && (
                          <p className="text-xs text-gray-600 mt-2">
                            On success: {step.on_success}
                          </p>
                        )}
                        {step.on_failure && (
                          <p className="text-xs text-gray-600">
                            On failure: {step.on_failure}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-6">
                  <p className="text-gray-500">No plan available</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="checkpoints">
            <Card>
              <CardHeader>
                <CardTitle>Checkpoints ({checkpoints.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {checkpoints.length === 0 ? (
                  <p className="text-gray-500">No checkpoints yet</p>
                ) : (
                  <div className="space-y-4">
                    {checkpoints.map((checkpoint) => (
                      <div
                        key={checkpoint.checkpoint_id}
                        className="border rounded p-4"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-mono text-sm">{checkpoint.checkpoint_id}</p>
                            <p className="text-xs text-gray-600">
                              Step: {checkpoint.step_id}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleResume(checkpoint.checkpoint_id)}
                          >
                            Resume
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500">
                          Created: {new Date(checkpoint.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="events">
            <EventLog events={events} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
