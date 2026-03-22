/**
 * CreateTaskForm component for creating new tasks.
 */

"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

export interface CreateTaskFormProps {
  onCreateTask: (userInput: string, constraints?: Record<string, any>) => void
  loading?: boolean
}

export function CreateTaskForm({ onCreateTask, loading }: CreateTaskFormProps) {
  const [userInput, setUserInput] = useState("")
  const [constraints, setConstraints] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!userInput.trim()) {
      alert("Please enter a task description")
      return
    }

    let constraintsObj: Record<string, any> | undefined
    if (constraints.trim()) {
      try {
        constraintsObj = JSON.parse(constraints)
      } catch (err) {
        alert("Invalid constraints JSON")
        return
      }
    }

    onCreateTask(userInput, constraintsObj)
    setUserInput("")
    setConstraints("")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Task</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="userInput" className="block text-sm font-medium mb-2">
              Task Description
            </label>
            <Textarea
              id="userInput"
              placeholder="Enter your task description..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div>
            <label htmlFor="constraints" className="block text-sm font-medium mb-2">
              Constraints (JSON, optional)
            </label>
            <Textarea
              id="constraints"
              placeholder='{"max_results": 5}'
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              rows={3}
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Creating..." : "Create Task"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
