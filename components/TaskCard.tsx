/**
 * TaskCard component for displaying task information.
 */

"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "./StatusBadge"
import { useRouter } from "next/navigation"

export interface TaskCardProps {
  taskId: string
  userInput: string
  status: string
  createdAt: string
}

export function TaskCard({ taskId, userInput, status, createdAt }: TaskCardProps) {
  const router = useRouter()

  const handleViewPipeline = () => {
    router.push(`/pipeline/${taskId}`)
  }

  const handleInspect = () => {
    router.push(`/debug/${taskId}`)
  }

  const truncatedInput = userInput.length > 100
    ? userInput.substring(0, 100) + "..."
    : userInput

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{taskId}</CardTitle>
          <StatusBadge status={status as any} />
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-4">{truncatedInput}</p>
        <div className="flex items-center gap-2">
          <Badge variant="default">{new Date(createdAt).toLocaleString()}</Badge>
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={handleInspect}>
            Inspect
          </Button>
          <Button size="sm" onClick={handleViewPipeline}>
            View Pipeline
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
