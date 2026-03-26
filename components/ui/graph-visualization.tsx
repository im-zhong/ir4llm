"use client"

import * as React from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { GraphVisualization as BaseGraphVisualization, type GraphVisualizationRef } from "@/components/graph/GraphVisualization"
import { GraphStructure } from "@/lib/models/graph"

interface GraphVisualizationProps {
  graphData?: GraphStructure
  readOnly?: boolean
  onNodeClick?: (node: any) => void
  onNodeEdit?: (node: any, newData: any) => void
  onNodesChange?: (changes: any[]) => void
  onEdgesChange?: (changes: any[]) => void
  onConnect?: (connection: any) => void
  direction?: "TB" | "LR"
  highlightedNodes?: string[]
  autoUpdateLayout?: boolean
  animatedUpdates?: boolean
  highlightRecentChanges?: boolean
  className?: string
  height?: string
}

export const GraphVisualization = React.forwardRef<
  GraphVisualizationRef,
  GraphVisualizationProps
>(
  (
    {
      graphData,
      readOnly,
      onNodeClick,
      onNodeEdit,
      onNodesChange,
      onEdgesChange,
      onConnect,
      direction = "TB",
      highlightedNodes = [],
      autoUpdateLayout = true,
      animatedUpdates = true,
      highlightRecentChanges = false,
      className,
      height = "100%",
    },
    ref
  ) => {
    return (
      <Card className={cn("overflow-hidden", className)}>
        <div style={{ height }} className="w-full">
          <BaseGraphVisualization
            ref={ref}
            graphData={graphData}
            readOnly={readOnly}
            onNodeClick={onNodeClick}
            onNodeEdit={onNodeEdit}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            direction={direction}
            highlightedNodes={highlightedNodes}
            autoUpdateLayout={autoUpdateLayout}
            animatedUpdates={animatedUpdates}
            highlightRecentChanges={highlightRecentChanges}
          />
        </div>
      </Card>
    )
  }
)

GraphVisualization.displayName = "GraphVisualization"
