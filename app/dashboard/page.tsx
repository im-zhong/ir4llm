/**
 * Dashboard page - List and manage tasks.
 */

"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CreateTaskForm } from "@/components/CreateTaskForm"
import { TaskCard } from "@/components/TaskCard"
import { StatusBadge } from "@/components/StatusBadge"
import { AppSidebar } from "@/components/app-sidebar"
import { Network, Sparkles } from "lucide-react"
import Link from "next/link"

export interface Task {
  task_id: string
  user_input: string
  constraints: Record<string, any>
  created_at: string
}

export interface TaskWithState extends Task {
  status: string
}

export default function DashboardPage() {
  const [tasks, setTasks] = useState<TaskWithState[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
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
        return
      }

      const data = await response.json()
      console.log("Tasks data:", data.tasks)

      // Fetch task states for each task
      const tasksWithState = await Promise.all(
        data.tasks.map(async (task: Task) => {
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
    } catch (error) {
      console.error("Error fetching tasks:", error)
    }
  }

  const handleCreateTask = async (userInput: string, constraints?: Record<string, any>) => {
    setLoading(true)
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_input: userInput, constraints }),
      })

      if (response.ok) {
        await fetchTasks()
      } else {
        const error = await response.json()
        alert(error.error || "Failed to create task")
      }
    } catch (error) {
      console.error("Error creating task:", error)
      alert("Failed to create task")
    } finally {
      setLoading(false)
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
        alert(error.error || "Failed to run task")
      }
    } catch (error) {
      console.error("Error running task:", error)
      alert("Failed to run task")
    }
  }

  useEffect(() => {
    fetchTasks()

    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchTasks, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <AppSidebar
      actions={
        <Button
          onClick={() => setRefreshing(true)}
          size="sm"
          className="w-full"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </Button>
      }
    >
      <div className="max-w-7xl mx-auto px-4 py-8">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar - Create Task Form */}
          <div className="lg:col-span-1">
            <CreateTaskForm onCreateTask={handleCreateTask} loading={loading} />
          </div>

          {/* Main Content - Features & Task List */}
          <div className="lg:col-span-2">
            {/* Features Section */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Features</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/graph-demo" className="block">
                  <Card className="hover:border-blue-500 hover:shadow-md transition-all duration-200 cursor-pointer">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                          <Network className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1">Graph Visualization</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Interactive graph demo with node editing, layout switching, and execution simulation
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>

                <Link href="/plan-mode" className="block">
                  <Card className="hover:border-purple-500 hover:shadow-md transition-all duration-200 cursor-pointer">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                          <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1">Plan Mode</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Conversational graph building with two-phase workflow and real-time visualization
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </div>

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Tasks ({tasks.length})</h2>
            </div>

            {tasks.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-lg">No tasks yet</p>
                <p className="text-sm">Create your first task to get started</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {tasks.map((task) => (
                  <Card key={task.task_id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{task.task_id}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {task.user_input.length > 200
                              ? task.user_input.substring(0, 200) + "..."
                              : task.user_input}
                          </p>
                        </div>
                        <StatusBadge status={task.status as any} />
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <span className="text-sm text-gray-500">
                          {new Date(task.created_at).toLocaleString()}
                        </span>
                        <div className="flex gap-2">
                          {task.status === "pending" && (
                            <Button
                              size="sm"
                              onClick={() => handleRunTask(task.task_id)}
                            >
                              Run Task
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateTo(`/pipeline/${task.task_id}`)}
                          >
                            Pipeline
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigateTo(`/debug/${task.task_id}`)}
                          >
                            Inspect
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppSidebar>
  )
}
