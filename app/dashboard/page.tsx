/**
 * Dashboard page - List and manage tasks.
 */

"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CreateTaskForm } from "@/components/CreateTaskForm"
import { TaskCard } from "@/components/TaskCard"
import { StatusBadge } from "@/components/StatusBadge"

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
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">IR4LLM</h1>
              <p className="text-sm text-gray-600">Information Retrieval via LLM</p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => navigateTo("/")}>
                Home
              </Button>
              <Button onClick={() => setRefreshing(true)}>
                {refreshing ? "Refreshing..." : "Refresh"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Sidebar - Create Task Form */}
          <div className="lg:col-span-1">
            <CreateTaskForm onCreateTask={handleCreateTask} loading={loading} />
          </div>

          {/* Main Content - Task List */}
          <div className="lg:col-span-2">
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
                  <div key={task.task_id} className="border rounded-lg p-4 bg-white">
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
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
