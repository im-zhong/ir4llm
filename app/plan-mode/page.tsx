"use client"

import * as React from "react"
import { randomUUID } from "crypto"
import { usePlanMode } from "@/hooks/usePlanMode"
import GraphVisualization, { type GraphVisualizationRef } from "@/components/graph/GraphVisualization"
import PlanModeChatInterface from "@/components/plan-mode/PlanModeChatInterface"
import PlanModeToolbar from "@/components/plan-mode/PlanModeToolbar"
import GraphStatusIndicator from "@/components/plan-mode/GraphStatusIndicator"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Target, ArrowRight, Keyboard, AlertCircle, Play, RotateCcw, ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

export default function PlanModePage() {
  const planMode = usePlanMode()
  const [userGoal, setUserGoal] = React.useState("")
  const [hasStarted, setHasStarted] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const graphRef = React.useRef<GraphVisualizationRef>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "Enter") {
        if (!hasStarted && userGoal.trim()) {
          e.preventDefault()
          handleStartPlanning()
        } else if (hasStarted && planMode.phase === "planning") {
          e.preventDefault()
          // Send message if chat input is focused
          const activeElement = document.activeElement as HTMLElement
          if (activeElement?.tagName === "TEXTAREA") {
            // Let the textarea handle it
          }
        }
      }
      if (e.key === "Escape" && hasStarted) {
        handleReset()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [hasStarted, userGoal, planMode.phase])

  const handleStartPlanning = async () => {
    if (!userGoal.trim()) return

    setError(null)
    try {
      const taskId = randomUUID()
      await planMode.createSession(userGoal, taskId)
      setHasStarted(true)
    } catch (error) {
      console.error("Error starting planning:", error)
      setError("Failed to start planning. Please try again.")
    }
  }

  const handleExecute = async () => {
    setError(null)
    try {
      await planMode.executePlan()
      if (graphRef.current) {
        setTimeout(
          () => graphRef.current?.fitView({ padding: 0.2, duration: 800 }),
          100
        )
      }
    } catch (error) {
      console.error("Error executing plan:", error)
      setError("Failed to execute plan. Please try again.")
    }
  }

  const handleReset = () => {
    if (
      !confirm(
        "Are you sure you want to reset? This will clear all progress."
      )
    ) {
      return
    }

    planMode.resetPlan()
    setHasStarted(false)
    setUserGoal("")
    setError(null)
  }

  const handleBack = () => {
    planMode.backToPlanning()
  }

  // Check if graph can be executed
  const canExecute =
    planMode.graph.graph &&
    Object.keys(planMode.graph.graph.nodes).length > 0 &&
    Object.values(planMode.graph.graph.nodes).some(
      (n) => n.type === "START"
    ) &&
    Object.values(planMode.graph.graph.nodes).some(
      (n) => n.type === "OUTPUT" || n.type === "HALT"
    )

  // Calculate progress
  const progress = planMode.isExecuting
    ? (planMode.graph.executedNodes?.length || 0) /
      (Object.keys(planMode.graph.graph?.nodes || {}).length || 1) * 100
    : 0

  // Initial goal input state
  if (!hasStarted) {
    return (
      <div className="h-full overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-3xl mx-auto">
            <Card className="shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl">Plan Mode</CardTitle>
                    <CardDescription>
                      Build and execute structured task plans with AI
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div>
                  <label htmlFor="goal" className="block text-sm font-medium mb-2">
                    What would you like to accomplish?
                  </label>
                  <Textarea
                    ref={textareaRef}
                    id="goal"
                    value={userGoal}
                    onChange={(e) => setUserGoal(e.target.value)}
                    placeholder="e.g., Search for recent AI papers and summarize key findings..."
                    rows={5}
                    className="min-h-[150px] text-base"
                  />
                  <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Keyboard className="h-3 w-3" />
                    Press <kbd className="px-1.5 py-0.5 rounded bg-muted text-xs">Ctrl + Enter</kbd> to start
                  </div>
                </div>

                <Button
                  onClick={handleStartPlanning}
                  disabled={!userGoal.trim()}
                  className="w-full text-lg h-12"
                  size="lg"
                >
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Start Planning
                </Button>

                <div className="pt-6 border-t">
                  <h3 className="text-sm font-semibold mb-3">How it works:</h3>
                  <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                    <li>Enter your goal above</li>
                    <li>Answer conversational questions to build graph</li>
                    <li>Watch graph update in real-time</li>
                    <li>Click "Execute Plan" when ready</li>
                    <li>Review results</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // Active planning/execution state with resizable panels
  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Toolbar */}
      <header className="border-b bg-background/50 backdrop-blur-sm">
        <PlanModeToolbar
          phase={planMode.phase}
          isExecuting={planMode.isExecuting}
          canExecute={canExecute}
          onExecute={handleExecute}
          onReset={handleReset}
          onBack={handleBack}
        />
      </header>

      {/* Progress bar during execution */}
      {planMode.isExecuting && (
        <div className="border-b bg-background/50">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Execution Progress</span>
                  <span className="text-sm text-muted-foreground">
                    {Math.round(progress)}%
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Error alert */}
      {error && (
        <div className="border-b bg-background/50">
          <div className="container mx-auto px-4 py-3">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        </div>
      )}

      {/* Main Content - Split Screen with Resizable Panels */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup>
          {/* Left Panel - Chat Interface */}
          <ResizablePanel defaultSize={40} minSize={30}>
            <div className="h-full border-r flex flex-col bg-muted/30">
              <div className="p-4 border-b bg-background/50">
                <h2 className="text-lg font-semibold">Conversation</h2>
                <p className="text-sm text-muted-foreground">
                  Build your plan by answering AI questions
                </p>
              </div>
              <ScrollArea className="flex-1">
                <div className="p-4">
                  <PlanModeChatInterface
                    currentQuestion={planMode.currentQuestion}
                    messages={planMode.conversation.messages}
                    onAnswer={planMode.sendAnswer}
                    onSendMessage={planMode.sendMessage}
                    disabled={
                      planMode.phase !== "planning" || planMode.isExecuting
                    }
                  />
                </div>
              </ScrollArea>
            </div>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right Panel - Graph Visualization */}
          <ResizablePanel defaultSize={60} minSize={30}>
            <div className="h-full flex flex-col">
              {/* Graph Status Indicator */}
              <div className="p-4 border-b bg-background/50">
                <GraphStatusIndicator
                  graph={planMode.graph.graph}
                  variables={planMode.graph.lastSyncTime ? {} : {}}
                  lastUpdated={planMode.graph.lastSyncTime}
                />
              </div>

              {/* Graph Visualization */}
              <div className="flex-1 bg-muted/30">
                <GraphVisualization
                  ref={graphRef}
                  graphData={planMode.graph.graph}
                  readOnly={planMode.phase !== "planning"}
                  direction="TB"
                  highlightedNodes={planMode.phase === "executing" ? [] : []}
                  autoUpdateLayout={true}
                  animatedUpdates={true}
                  highlightRecentChanges={true}
                />
              </div>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  )
}
