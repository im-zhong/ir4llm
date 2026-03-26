"use client"

import * as React from "react"
import {
  ArrowDownToLine,
  ArrowRight,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Eye,
  Edit,
  HelpCircle,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { NodeType } from "@/lib/models/graph"
import { cn } from "@/lib/utils"

interface GraphToolbarProps {
  onLayout: (direction: "TB" | "LR") => void
  onAddNode?: (type: NodeType) => void
  onClearAll?: () => void
  onZoomIn?: () => void
  onZoomOut?: () => void
  onFitView?: () => void
  readOnly?: boolean
  isViewMode?: boolean
  onViewModeChange?: (viewMode: boolean) => void
  direction?: "TB" | "LR"
}

const NODE_TYPES: { type: NodeType; label: string; icon: any }[] = [
  { type: "START", label: "Start", icon: Check },
  { type: "SEARCH", label: "Search", icon: Plus },
  { type: "READ", label: "Read", icon: Plus },
  { type: "VERIFY", label: "Verify", icon: Plus },
  { type: "SUMMARIZE", label: "Summarize", icon: Plus },
  { type: "OUTPUT", label: "Output", icon: Plus },
  { type: "BRANCH", label: "Branch", icon: Plus },
  { type: "LOOP_START", label: "Loop", icon: Plus },
  { type: "PARALLEL", label: "Parallel", icon: Plus },
  { type: "SWITCH", label: "Switch", icon: Plus },
  { type: "CHAT", label: "Chat", icon: Plus },
  { type: "TOOL", label: "Tool", icon: Plus },
  { type: "CALL", label: "Call", icon: Plus },
  { type: "HALT", label: "Halt", icon: Plus },
]

export function GraphToolbar({
  onLayout,
  onAddNode,
  onClearAll,
  onZoomIn,
  onZoomOut,
  onFitView,
  readOnly = false,
  isViewMode = true,
  onViewModeChange,
  direction = "TB",
}: GraphToolbarProps) {
  const [showHelp, setShowHelp] = React.useState(false)

  return (
    <TooltipProvider>
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        {/* Layout controls */}
        <div className="flex gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => onLayout("TB")}
                size="sm"
                variant={direction === "TB" ? "default" : "outline"}
              >
                <ArrowDownToLine className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Top to bottom layout</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => onLayout("LR")}
                size="sm"
                variant={direction === "LR" ? "default" : "outline"}
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Left to right layout</TooltipContent>
          </Tooltip>
        </div>

        {/* Zoom controls */}
        {(onZoomIn || onZoomOut || onFitView) && (
          <div className="flex gap-2">
            {onZoomIn && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={onZoomIn} size="sm" variant="outline">
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom in</TooltipContent>
              </Tooltip>
            )}
            {onZoomOut && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={onZoomOut} size="sm" variant="outline">
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom out</TooltipContent>
              </Tooltip>
            )}
            {onFitView && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={onFitView} size="sm" variant="outline">
                    <Maximize className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Fit to view</TooltipContent>
              </Tooltip>
            )}
          </div>
        )}

        {/* View/Edit mode toggle */}
        {!readOnly && onViewModeChange && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => onViewModeChange(!isViewMode)}
                size="sm"
                variant={isViewMode ? "outline" : "default"}
              >
                {isViewMode ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <Edit className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isViewMode ? "View mode" : "Edit mode"}</TooltipContent>
          </Tooltip>
        )}

        {/* Add node button */}
        {!readOnly && onAddNode && !isViewMode && (
          <div className="relative">
            <Select onValueChange={(value) => onAddNode(value as NodeType)}>
              <SelectTrigger size="sm" className="w-[120px]">
                <Plus className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Add node" />
              </SelectTrigger>
              <SelectContent>
                {NODE_TYPES.map(({ type, label, icon: Icon }) => (
                  <SelectItem key={type} value={type}>
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Clear all button */}
        {!readOnly && onClearAll && !isViewMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button onClick={onClearAll} size="sm" variant="destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Clear all</TooltipContent>
          </Tooltip>
        )}

        {/* Help button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={() => setShowHelp(true)}
              size="sm"
              variant="ghost"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Help</TooltipContent>
        </Tooltip>
      </div>

      {/* Help dialog */}
      <Dialog open={showHelp} onOpenChange={setShowHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Graph Visualization Help</DialogTitle>
            <DialogDescription>
              Learn how to navigate and interact with the graph
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <p className="font-medium">Navigation</p>
              <p className="text-muted-foreground">
                Click and drag to pan, scroll to zoom. Use minimap to navigate.
              </p>
            </div>
            <div>
              <p className="font-medium">Selection</p>
              <p className="text-muted-foreground">
                Click on a node to view its details in side panel.
              </p>
            </div>
            <div>
              <p className="font-medium">Layout</p>
              <p className="text-muted-foreground">
                Use TB (top-to-bottom) or LR (left-to-right) buttons to reorganize graph.
              </p>
            </div>
            <div>
              <p className="font-medium">Edit Mode</p>
              <p className="text-muted-foreground">
                Toggle Edit mode to add, remove, or modify nodes and connections.
              </p>
            </div>
            <div>
              <p className="font-medium">Node Types</p>
              <p className="text-muted-foreground">
                Each color represents a different type of operation.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}
