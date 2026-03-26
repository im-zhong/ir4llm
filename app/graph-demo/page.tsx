"use client"

import * as React from "react"
import { ReactFlowProvider, useReactFlow, Node } from "reactflow"
import BaseGraphVisualization from "@/components/graph/GraphVisualization"
import ExecutionSimulator from "@/components/graph/ExecutionSimulator"
import { presetGraphs } from "@/data/mockGraph"
import { GraphStructure, NodeType, GraphEvent } from "@/lib/models/graph"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable"
import { Card, CardContent } from "@/components/ui/card"
import { Network, Play, Pause, RotateCcw, SkipForward } from "lucide-react"
import { cn } from "@/lib/utils"

function GraphDemoContent() {
  const { zoomIn, zoomOut, fitView } = useReactFlow()

  // Graph state
  const [currentGraph, setCurrentGraph] = React.useState<GraphStructure | undefined>(
    presetGraphs.linear.graph
  )
  const [selectedNode, setSelectedNode] = React.useState<Node | null>(null)
  const [showDetailsPanel, setShowDetailsPanel] = React.useState(false)
  const [direction, setDirection] = React.useState<"TB" | "LR">("TB")
  const [isViewMode, setIsViewMode] = React.useState(true)

  // Execution simulation state
  const [isRunning, setIsRunning] = React.useState(false)
  const [currentNodeId, setCurrentNodeId] = React.useState<string | null>(null)
  const [executedPath, setExecutedPath] = React.useState<string[]>([])
  const [events, setEvents] = React.useState<GraphEvent[]>([])
  const [iterationCount, setIterationCount] = React.useState(0)
  const [loopStack, setLoopStack] = React.useState<string[]>([])

  // Start simulation
  const handleStartSimulation = React.useCallback(() => {
    if (!currentGraph) return

    const startNode = Object.values(currentGraph.nodes).find((n) => n.type === "START")
    if (!startNode) return

    setIsRunning(true)
    setCurrentNodeId(startNode.id)
    setExecutedPath([startNode.id])
    setEvents([
      {
        event_type: "node_started",
        node_id: startNode.id,
        timestamp: new Date(),
        data: { type: startNode.type },
      },
    ])
  }, [currentGraph])

  // Stop simulation
  const handleStopSimulation = React.useCallback(() => {
    setIsRunning(false)
  }, [])

  // Reset simulation
  const handleResetSimulation = React.useCallback(() => {
    setIsRunning(false)
    setCurrentNodeId(null)
    setExecutedPath([])
    setEvents([])
    setIterationCount(0)
    setLoopStack([])
  }, [])

  // Step through execution
  const handleStepSimulation = React.useCallback(() => {
    if (!currentGraph || !currentNodeId || !isRunning) return

    const currentNode = currentGraph.nodes[currentNodeId]
    const outgoingEdges = currentGraph.edges.filter((e) => e.from === currentNodeId)

    if (outgoingEdges.length === 0) {
      // End of execution
      setEvents((prev) => [
        ...prev,
        {
          event_type: "TASK_COMPLETED",
          node_id: currentNodeId,
          timestamp: new Date(),
        },
      ])
      setIsRunning(false)
      return
    }

    let nextNodeId: string | null = null
    let eventType: string = "node_started"

    // Handle different node types
    switch (currentNode.type) {
      case "BRANCH":
        // Simple branching logic (random for demo)
        nextNodeId =
          Math.random() > 0.5
            ? outgoingEdges.find((e) => e.label === "True")?.to ||
              outgoingEdges[0].to
            : outgoingEdges.find((e) => e.label === "False")?.to ||
              outgoingEdges[1]?.to || outgoingEdges[0].to
        eventType = "branch_taken"
        break

      case "LOOP_START":
        if (
          outgoingEdges.some((e) => e.label === "Continue") &&
          iterationCount < (currentNode.max_iterations || 5)
        ) {
          nextNodeId =
            outgoingEdges.find((e) => e.label === "Continue")?.to ||
            outgoingEdges[0].to
          setIterationCount((prev) => prev + 1)
          eventType = "loop_iteration"
          setLoopStack((prev) => [...prev, currentNodeId])
        } else {
          nextNodeId =
            outgoingEdges.find((e) => e.label === "Exit")?.to ||
            outgoingEdges[1]?.to || outgoingEdges[0].to
          setLoopStack((prev) => prev.filter((id) => id !== currentNodeId))
        }
        break

      case "PARALLEL":
        // Pick first branch for simplicity in demo
        nextNodeId = outgoingEdges[0]?.to || null
        eventType = "parallel_started"
        break

      case "SWITCH":
        // Pick a random case for demo
        nextNodeId =
          outgoingEdges[Math.floor(Math.random() * outgoingEdges.length)].to
        eventType = "switch_case"
        break

      default:
        // Linear execution
        nextNodeId = outgoingEdges[0]?.to || null
    }

    if (nextNodeId && nextNodeId !== currentNodeId && !executedPath.includes(nextNodeId)) {
      setCurrentNodeId(nextNodeId)
      setExecutedPath((prev) => [...prev, nextNodeId!])
      setEvents((prev) => [
        ...prev,
        {
          event_type: eventType as any,
          node_id: currentNodeId,
          timestamp: new Date(),
          data: { next_node: nextNodeId },
        },
        {
          event_type: "node_completed",
          node_id: currentNodeId,
          timestamp: new Date(),
        },
        {
          event_type: "node_started",
          node_id: nextNodeId,
          timestamp: new Date(),
          data: { type: currentGraph.nodes[nextNodeId].type },
        },
      ])
    } else {
      // Loop back or end
      setIsRunning(false)
    }
  }, [currentGraph, currentNodeId, isRunning, iterationCount, executedPath])

  // Node click handler
  const handleNodeClick = React.useCallback((node: Node) => {
    setSelectedNode(node)
    setShowDetailsPanel(true)
  }, [])

  // Layout handler
  const handleLayout = React.useCallback((newDirection: "TB" | "LR") => {
    setDirection(newDirection)
  }, [])

  // Load preset graph
  const handleLoadPreset = React.useCallback(
    (presetKey: string) => {
      handleResetSimulation()
      setShowDetailsPanel(false)
      setCurrentGraph(presetGraphs[presetKey].graph)
    },
    [handleResetSimulation]
  )

  // Clear all handler
  const handleClearAll = React.useCallback(() => {
    handleResetSimulation()
    setCurrentGraph(undefined)
    setShowDetailsPanel(false)
  }, [handleResetSimulation])

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Header with controls */}
      <header className="border-b bg-background/50 backdrop-blur-sm px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Network className="h-5 w-5 text-primary" />
              <h1 className="font-semibold">Graph Visualization Demo</h1>
            </div>

            {/* Preset selector */}
            <Select
              value={
                currentGraph
                  ? Object.keys(presetGraphs).find(
                      (key) => presetGraphs[key].graph === currentGraph
                    ) || "custom"
                  : "custom"
              }
              onValueChange={(value) => {
                if (value !== "custom") {
                  handleLoadPreset(value)
                }
              }}
            >
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Select graph" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Custom Graph</SelectItem>
                {Object.entries(presetGraphs).map(([key, value]) => (
                  <SelectItem key={key} value={key}>
                    {value.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Graph description */}
            {currentGraph && (
              <p className="text-sm text-muted-foreground">
                {
                  Object.entries(presetGraphs).find(
                    ([, value]) => value.graph === currentGraph
                  )?.[1]?.description || "Custom graph"
                }
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {!isViewMode && (
              <Button
                onClick={handleClearAll}
                variant="destructive"
                size="sm"
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content with resizable panels */}
      <ResizablePanelGroup className="flex-1">
        {/* Left panel - Graph */}
        <ResizablePanel defaultSize={65} minSize={30}>
          <div className="h-full relative bg-muted/30">
            {currentGraph ? (
              <div className="h-full">
                <BaseGraphVisualization
                  graphData={currentGraph}
                  readOnly={isViewMode}
                  onNodeClick={handleNodeClick}
                  direction={direction}
                  highlightedNodes={executedPath}
                />
              </div>
            ) : (
              <Card className="absolute inset-4">
                <CardContent className="flex flex-col items-center justify-center h-full py-12">
                  <Network className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No graph loaded</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Select a preset graph to get started
                  </p>
                  <Select onValueChange={(value) => value && handleLoadPreset(value)}>
                    <SelectTrigger className="w-[280px]">
                      <SelectValue placeholder="Select a preset graph..." />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(presetGraphs).map(([key, value]) => (
                        <SelectItem key={key} value={key}>
                          {value.name} - {value.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>
            )}
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        {/* Right panel - Execution simulator */}
        <ResizablePanel defaultSize={35} minSize={20}>
          <div className="h-full border-l bg-background">
            {currentGraph ? (
              <ExecutionSimulator
                graphData={currentGraph}
                isRunning={isRunning}
                onStart={handleStartSimulation}
                onStop={handleStopSimulation}
                onStep={handleStepSimulation}
                onReset={handleResetSimulation}
                currentNodeId={currentNodeId}
                executedPath={executedPath}
                events={events}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                Load a graph to start simulation
              </div>
            )}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Node details panel */}
      {showDetailsPanel && selectedNode && (
        <Sheet open={showDetailsPanel} onOpenChange={setShowDetailsPanel}>
          <SheetContent side="right" className="w-[400px]">
            <SheetHeader>
              <SheetTitle>Node Details</SheetTitle>
            </SheetHeader>
            <div className="space-y-4 py-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Type
                </label>
                <p className="text-sm mt-1 font-medium">
                  {selectedNode.data.type}
                </p>
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  ID
                </label>
                <p className="text-sm font-mono mt-1">{selectedNode.id}</p>
              </div>
              {selectedNode.data.args &&
                Object.keys(selectedNode.data.args).length > 0 && (
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Arguments
                    </label>
                    <pre className="text-xs font-mono bg-muted p-3 rounded mt-1 overflow-x-auto">
                      {JSON.stringify(selectedNode.data.args, null, 2)}
                    </pre>
                  </div>
                )}
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase">
                  Status
                </label>
                <div className="mt-1">
                  <Badge
                    variant={executedPath.includes(selectedNode.id) ? "success" : "default"}
                    className={cn(
                      executedPath.includes(selectedNode.id) &&
                        "bg-green-500 text-white hover:bg-green-600"
                    )}
                  >
                    {executedPath.includes(selectedNode.id) ? "Executed" : "Pending"}
                  </Badge>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  )
}

export default function GraphDemoPage() {
  return (
    <ReactFlowProvider>
      <GraphDemoContent />
    </ReactFlowProvider>
  )
}
