/**
 * Toolbar component for graph visualization.
 * Provides controls for layout, adding nodes, view/edit mode, and simulation.
 */

'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { NodeType } from '@/lib/models/graph';

interface GraphToolbarProps {
  onLayout: (direction: 'TB' | 'LR') => void;
  onAddNode?: (type: NodeType) => void;
  onClearAll?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFitView?: () => void;
  readOnly?: boolean;
  isViewMode?: boolean;
  onViewModeChange?: (viewMode: boolean) => void;
  direction?: 'TB' | 'LR';
}

const NODE_TYPES: { type: NodeType; label: string }[] = [
  { type: 'START', label: 'Start' },
  { type: 'SEARCH', label: 'Search' },
  { type: 'READ', label: 'Read' },
  { type: 'VERIFY', label: 'Verify' },
  { type: 'SUMMARIZE', label: 'Summarize' },
  { type: 'OUTPUT', label: 'Output' },
  { type: 'BRANCH', label: 'Branch' },
  { type: 'LOOP_START', label: 'Loop' },
  { type: 'PARALLEL', label: 'Parallel' },
  { type: 'SWITCH', label: 'Switch' },
  { type: 'CHAT', label: 'Chat' },
  { type: 'TOOL', label: 'Tool' },
  { type: 'CALL', label: 'Call' },
  { type: 'HALT', label: 'Halt' },
];

export default function GraphToolbar({
  onLayout,
  onAddNode,
  onClearAll,
  onZoomIn,
  onZoomOut,
  onFitView,
  readOnly = false,
  isViewMode = true,
  onViewModeChange,
  direction = 'TB',
}: GraphToolbarProps) {
  const [showAddNodeMenu, setShowAddNodeMenu] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  return (
    <>
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
        {/* Layout controls */}
        <div className="flex gap-2">
          <Button
            onClick={() => onLayout('TB')}
            size="sm"
            variant={direction === 'TB' ? 'default' : 'outline'}
            title="Top to bottom layout"
          >
            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
            TB
          </Button>
          <Button
            onClick={() => onLayout('LR')}
            size="sm"
            variant={direction === 'LR' ? 'default' : 'outline'}
            title="Left to right layout"
          >
            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
            LR
          </Button>
        </div>

        {/* Zoom controls */}
        {(onZoomIn || onZoomOut || onFitView) && (
          <div className="flex gap-2">
            {onZoomIn && (
              <Button onClick={onZoomIn} size="sm" variant="outline" title="Zoom in">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                </svg>
              </Button>
            )}
            {onZoomOut && (
              <Button onClick={onZoomOut} size="sm" variant="outline" title="Zoom out">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
                </svg>
              </Button>
            )}
            {onFitView && (
              <Button onClick={onFitView} size="sm" variant="outline" title="Fit to view">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </Button>
            )}
          </div>
        )}

        {/* View/Edit mode toggle */}
        {!readOnly && onViewModeChange && (
          <Button
            onClick={() => onViewModeChange(!isViewMode)}
            size="sm"
            variant={isViewMode ? 'outline' : 'default'}
          >
            {isViewMode ? (
              <>
                <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </>
            )}
          </Button>
        )}

        {/* Add node button */}
        {!readOnly && onAddNode && !isViewMode && (
          <div className="relative">
            <Button
              onClick={() => setShowAddNodeMenu(!showAddNodeMenu)}
              size="sm"
              variant="outline"
            >
              <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Node
            </Button>

            {showAddNodeMenu && (
              <div className="absolute top-full left-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
                {NODE_TYPES.map(({ type, label }) => (
                  <button
                    key={type}
                    onClick={() => {
                      onAddNode(type);
                      setShowAddNodeMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Clear all button */}
        {!readOnly && onClearAll && !isViewMode && (
          <Button onClick={onClearAll} size="sm" variant="destructive">
            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear
          </Button>
        )}

        {/* Help button */}
        <Button
          onClick={() => setShowHelp(true)}
          size="sm"
          variant="ghost"
          title="Help"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </Button>
      </div>

      {/* Help modal */}
      {showHelp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Graph Visualization Help</h3>
              <button
                onClick={() => setShowHelp(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3 text-sm text-gray-700">
              <p>
                <strong>Navigation:</strong> Click and drag to pan, scroll to zoom. Use
                the minimap to navigate.
              </p>
              <p>
                <strong>Selection:</strong> Click on a node to view its details in the
                side panel.
              </p>
              <p>
                <strong>Layout:</strong> Use TB (top-to-bottom) or LR (left-to-right)
                buttons to reorganize the graph.
              </p>
              <p>
                <strong>Edit Mode:</strong> Toggle Edit mode to add, remove, or modify
                nodes and connections.
              </p>
              <p>
                <strong>Node Types:</strong> Each color represents a different type of
                operation (green=Start, red=Halt, amber=Branch, purple=Loop, etc.).
              </p>
            </div>

            <Button onClick={() => setShowHelp(false)} className="w-full mt-4">
              Got it
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
