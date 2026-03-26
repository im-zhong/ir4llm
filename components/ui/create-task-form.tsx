"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { cn } from "@/lib/utils"

interface CreateTaskFormProps {
  onSubmit: (data: { name: string; description: string; constraints?: string }) => Promise<void>
  loading?: boolean
  error?: string
  className?: string
}

export function CreateTaskForm({
  onSubmit,
  loading = false,
  error,
  className,
}: CreateTaskFormProps) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [constraints, setConstraints] = React.useState("")
  const [isValid, setIsValid] = React.useState(false)

  React.useEffect(() => {
    const valid = name.trim().length > 0 && description.trim().length > 0
    setIsValid(valid)
  }, [name, description])

  // Auto-save draft to localStorage
  React.useEffect(() => {
    const draft = { name, description, constraints }
    localStorage.setItem("task-draft", JSON.stringify(draft))
  }, [name, description, constraints])

  // Load draft on mount
  React.useEffect(() => {
    const saved = localStorage.getItem("task-draft")
    if (saved) {
      try {
        const draft = JSON.parse(saved)
        setName(draft.name || "")
        setDescription(draft.description || "")
        setConstraints(draft.constraints || "")
      } catch (e) {
        console.error("Failed to load draft:", e)
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isValid && !loading) {
      const data: { name: string; description: string; constraints?: string } = {
        name: name.trim(),
        description: description.trim(),
      }
      if (constraints.trim()) {
        try {
          // Validate JSON
          JSON.parse(constraints.trim())
          data.constraints = constraints.trim()
        } catch (e) {
          alert("Constraints must be valid JSON")
          return
        }
      }
      await onSubmit(data)
      // Clear form and draft
      setName("")
      setDescription("")
      setConstraints("")
      localStorage.removeItem("task-draft")
    }
  }

  const isConstraintsValid = () => {
    if (!constraints.trim()) return true
    try {
      JSON.parse(constraints.trim())
      return true
    } catch {
      return false
    }
  }

  return (
    <Card className={cn("", className)}>
      <CardHeader>
        <CardTitle>Create New Task</CardTitle>
        <CardDescription>
          Define a task for the IR4LLM system to execute
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Task Name
            </label>
            <Input
              id="name"
              placeholder="e.g., Research AI safety measures"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="description"
              placeholder="Describe the task in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="constraints" className="text-sm font-medium">
              Constraints (JSON, optional)
            </label>
            <Textarea
              id="constraints"
              placeholder='{"maxSteps": 10, "timeout": 300}'
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              disabled={loading}
              rows={3}
              className={cn(
                !isConstraintsValid() && constraints.trim() && "border-destructive"
              )}
            />
            {!isConstraintsValid() && constraints.trim() && (
              <p className="text-xs text-destructive">
                Invalid JSON format
              </p>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setName("")
                setDescription("")
                setConstraints("")
                localStorage.removeItem("task-draft")
              }}
              disabled={loading}
            >
              Clear
            </Button>
            <Button
              type="submit"
              disabled={!isValid || loading || !isConstraintsValid()}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Task
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
