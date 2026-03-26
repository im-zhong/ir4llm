"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { PageHeader } from "@/components/ui/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TaskTable, type Task } from "@/components/ui/task-table"
import { CreateTaskForm } from "@/components/ui/create-task-form"
import { StatusBadge } from "@/components/ui/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Network, Sparkles } from "lucide-react"
import Link from "next/link"

interface DashboardTask {
  task_id: string
  user_input: string
  constraints: Record<string, any>
  created_at: string
  status?: string
}

export default function DashboardPage() {
  const [tasks, setTasks] = React.useState<DashboardTask[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | undefined>(undefined)
  const router = useRouter()

  const navigateTo = (path: string) => {
    router.push(path)
  }

  const fetchTasks = async () => {
    try {
      const response = await fetch("/api/tasks")

      if (!response.ok) {
        const errorText = await response.text()
        console.error("API Error:", response.status, errorText)
        setError(`Failed to fetch tasks: ${response.status}`)
        return
      }

      const data = await response.json()

      // Fetch task states for each task
      const tasksWithState = await Promise.all(
        data.tasks.map(async (task: DashboardTask) => {
          try {
            const stateResponse = await fetch(`/api/tasks/${task.task_id}`)
            const stateData = await stateResponse.json()
            return {
              ...task,
              status: stateData.task_state?.status || "pending",
            }
          } catch {
            return { ...task, status: "pending" }
          }
        })
      )

      setTasks(tasksWithState)
      setError(undefined)
    } catch (error) {
      console.error("Error fetching tasks:", error)
      setError("Failed to fetch tasks. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTask = async (data: { name: string; description: string; constraints?: string }) => {
    try {
      const constraintsObj = data.constraints ? JSON.parse(data.constraints) : undefined

      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_input: data.description,
          constraints: constraintsObj,
        }),
      })

      if (response.ok) {
        await fetchTasks()
      } else {
        const error = await response.json()
        setError(error.error || "Failed to create task")
      }
    } catch (error) {
      console.error("Error creating task:", error)
      setError("Failed to create task. Please try again.")
    }
  }

  const handleRunTask = async (taskId: string) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}/run`, {
        method: "POST",
      })

      if (response.ok) {
        await fetchTasks()
      } else {
        const error = await response.json()
        setError(error.error || "Failed to run task")
      }
    } catch (error) {
      console.error("Error running task:", error)
      setError("Failed to run task. Please try again.")
    }
  }

  const handleInspectTask = (taskId: string) => {
    navigateTo(`/debug/${taskId}`)
  }

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Are you sure you want to delete this task?")) {
      return
    }

    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setTasks((prev) => prev.filter((t) => t.task_id !== taskId))
      } else {
        setError("Failed to delete task")
      }
    } catch (error) {
      console.error("Error deleting task:", error)
      setError("Failed to delete task. Please try again.")
    }
  }

  // Convert DashboardTask to Task for TaskTable
  const convertToTask = (dashboardTask: DashboardTask): Task => ({
    id: dashboardTask.task_id,
    name: dashboardTask.task_id,
    description: dashboardTask.user_input,
    status: (dashboardTask.status || "pending") as Task["status"],
    createdAt: new Date(dashboardTask.created_at),
    updatedAt: new Date(dashboardTask.created_at),
  })

  React.useEffect(() => {
    fetchTasks()

    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchTasks, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        <PageHeader
          title="Dashboard"
          description="Manage your IR4LLM tasks and executions"
          actions={
            <Button onClick={fetchTasks} variant="outline" size="sm">
              Refresh
            </Button>
          }
        />

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar - Create Task Form */}
          <div className="lg:col-span-1">
            <CreateTaskForm onSubmit={handleCreateTask} error={error} />
          </div>

          {/* Main Content - Features & Task List */}
          <div className="lg:col-span-2 space-y-8">
            {/* Features Section */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Features</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/graph-demo">
                  <Card className="hover:shadow-md transition-all cursor-pointer group">
                    <CardHeader>
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                          <Network className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-lg">Graph Visualization</CardTitle>
                          <CardDescription>
                            Interactive graph demo with node editing, layout
                            switching, and execution simulation
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>

                <Link href="/plan-mode">
                  <Card className="hover:shadow-md transition-all cursor-pointer group">
                    <CardHeader>
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                          <Sparkles className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-lg">Plan Mode</CardTitle>
                          <CardDescription>
                            Conversational graph building with two-phase workflow
                            and real-time visualization
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              </div>
            </div>

            {/* Task List */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">
                  Tasks ({tasks.length})
                </h2>
              </div>

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex gap-4 p-4 border rounded-lg">
                      <Skeleton className="h-8 w-8 flex-shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/4" />
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-4 w-1/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : tasks.length === 0 ? (
                <Card>
                  <CardContent className="py-12">
                    <div className="text-center">
                      <Network className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">
                        No tasks yet
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Create your first task to get started
                      </p>
                      <Button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                        Create Task
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <TaskTable
                  tasks={tasks.map(convertToTask)}
                  loading={loading}
                  onRun={handleRunTask}
                  onInspect={handleInspectTask}
                  onDelete={handleDeleteTask}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
