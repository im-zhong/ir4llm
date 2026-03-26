/**
 * Demo page for execution graph visualization.
 * Showcases full interactivity with preset graphs, toolbar, and execution simulation.
 */

'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ReactFlowProvider, useReactFlow, Node } from 'reactflow';

import GraphVisualization from '@/components/graph/GraphVisualization';
import GraphToolbar from '@/components/graph/GraphToolbar';
import ExecutionSimulator from '@/components/graph/ExecutionSimulator';
import { presetGraphs } from '@/data/mockGraph';
import { GraphStructure, NodeType, GraphEvent } from '@/lib/models/graph';
import { Button } from '@/components/ui/button';

function GraphDemoContent() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  // Graph state
  const [currentGraph, setCurrentGraph] = useState<GraphStructure | undefined>(
    presetGraphs.linear.graph
  );
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);
  const [direction, setDirection] = useState<'TB' | 'LR'>('TB');
  const [isViewMode, setIsViewMode] = useState(true);

  // Execution simulation state
  const [isRunning, setIsRunning] = useState(false);
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [executedPath, setExecutedPath] = useState<string[]>([]);
  const [events, setEvents] = useState<GraphEvent[]>([]);
  const [iterationCount, setIterationCount] = useState(0);
  const [loopStack, setLoopStack] = useState<string[]>([]);

  // Start simulation
  const handleStartSimulation = useCallback(() => {
    if (!currentGraph) return;

    const startNode = Object.values(currentGraph.nodes).find((n) => n.type === 'START');
    if (!startNode) return;

    setIsRunning(true);
    setCurrentNodeId(startNode.id);
    setExecutedPath([startNode.id]);
    setEvents([
      {
        event_type: 'node_started',
        node_id: startNode.id,
        timestamp: new Date(),
        data: { type: startNode.type },
      },
    ]);
  }, [currentGraph]);

  // Stop simulation
  const handleStopSimulation = useCallback(() => {
    setIsRunning(false);
  }, []);

  // Reset simulation
  const handleResetSimulation = useCallback(() => {
    setIsRunning(false);
    setCurrentNodeId(null);
    setExecutedPath([]);
    setEvents([]);
    setIterationCount(0);
    setLoopStack([]);
  }, []);

  // Step through execution
  const handleStepSimulation = useCallback(() => {
    if (!currentGraph || !currentNodeId || !isRunning) return;

    const currentNode = currentGraph.nodes[currentNodeId];
    const outgoingEdges = currentGraph.edges.filter((e) => e.from === currentNodeId);

    if (outgoingEdges.length === 0) {
      // End of execution
      setEvents((prev) => [
        ...prev,
        {
          event_type: 'TASK_COMPLETED',
          node_id: currentNodeId,
          timestamp: new Date(),
        },
      ]);
      setIsRunning(false);
      return;
    }

    let nextNodeId: string | null = null;
    let eventType: string = 'node_started';

    // Handle different node types
    switch (currentNode.type) {
      case 'BRANCH':
        // Simple branching logic (random for demo)
        nextNodeId = Math.random() > 0.5
          ? outgoingEdges.find((e) => e.label === 'True')?.to || outgoingEdges[0].to
          : outgoingEdges.find((e) => e.label === 'False')?.to || outgoingEdges[1]?.to || outgoingEdges[0].to;
        eventType = 'branch_taken';
        break;

      case 'LOOP_START':
        if (outgoingEdges.some((e) => e.label === 'Continue') && iterationCount < (currentNode.max_iterations || 5)) {
          nextNodeId = outgoingEdges.find((e) => e.label === 'Continue')?.to || outgoingEdges[0].to;
          setIterationCount((prev) => prev + 1);
          eventType = 'loop_iteration';
          setLoopStack((prev) => [...prev, currentNodeId]);
        } else {
          nextNodeId = outgoingEdges.find((e) => e.label === 'Exit')?.to || outgoingEdges[1]?.to || outgoingEdges[0].to;
          setLoopStack((prev) => prev.filter((id) => id !== currentNodeId));
        }
        break;

      case 'PARALLEL':
        // Pick first branch for simplicity in demo
        nextNodeId = outgoingEdges[0]?.to || null;
        eventType = 'parallel_started';
        break;

      case 'SWITCH':
        // Pick a random case for demo
        nextNodeId = outgoingEdges[Math.floor(Math.random() * outgoingEdges.length)].to;
        eventType = 'switch_case';
        break;

      default:
        // Linear execution
        nextNodeId = outgoingEdges[0]?.to || null;
    }

    if (nextNodeId && nextNodeId !== currentNodeId && !executedPath.includes(nextNodeId)) {
      setCurrentNodeId(nextNodeId);
      setExecutedPath((prev) => [...prev, nextNodeId!]);
      setEvents((prev) => [
        ...prev,
        {
          event_type: eventType as any,
          node_id: currentNodeId,
          timestamp: new Date(),
          data: { next_node: nextNodeId },
        },
        {
          event_type: 'node_completed',
          node_id: currentNodeId,
          timestamp: new Date(),
        },
        {
          event_type: 'node_started',
          node_id: nextNodeId,
          timestamp: new Date(),
          data: { type: currentGraph.nodes[nextNodeId].type },
        },
      ]);
    } else {
      // Loop back or end
      setIsRunning(false);
    }
  }, [currentGraph, currentNodeId, isRunning, iterationCount, executedPath]);

  // Node click handler
  const handleNodeClick = useCallback((node: Node) => {
    setSelectedNode(node);
    setShowDetailsPanel(true);
  }, []);

  // Node edit handler
  const handleNodeEdit = useCallback(
    (node: Node, newData: any) => {
      if (!currentGraph) return;

      setCurrentGraph({
        ...currentGraph,
        nodes: {
          ...currentGraph.nodes,
          [node.id]: { ...currentGraph.nodes[node.id], ...newData },
        },
      });
      setSelectedNode({ ...node, data: newData });
    },
    [currentGraph]
  );

  // Layout handler
  const handleLayout = useCallback((newDirection: 'TB' | 'LR') => {
    setDirection(newDirection);
  }, []);

  // Add node handler
  const handleAddNode = useCallback(
    (type: NodeType) => {
      if (!currentGraph) return;

      const newNodeId = `node_${Date.now()}`;
      const newNode: GraphStructure['nodes'][string] = {
        id: newNodeId,
        type,
        position: { x: 100, y: 100 },
      };

      // Add default args based on type
      if (type === 'SEARCH') {
        newNode.args = { query: 'new search', source: 'database' };
      } else if (type === 'BRANCH') {
        newNode.condition = 'condition';
        newNode.true_branch = 'node_true';
        newNode.false_branch = 'node_false';
      }

      setCurrentGraph({
        ...currentGraph,
        nodes: { ...currentGraph.nodes, [newNodeId]: newNode },
      });
    },
    [currentGraph]
  );

  // Clear all handler
  const handleClearAll = useCallback(() => {
    handleResetSimulation();
    setCurrentGraph(undefined);
    setShowDetailsPanel(false);
  }, [handleResetSimulation]);

  // Load preset graph
  const handleLoadPreset = useCallback(
    (presetKey: string) => {
      handleResetSimulation();
      setShowDetailsPanel(false);
      setCurrentGraph(presetGraphs[presetKey].graph);
    },
    [handleResetSimulation]
  );

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Execution Graph Visualization
            </h1>
            <p className="text-sm text-gray-600">
              Interactive visualization of IR4LLM execution plans
            </p>
          </div>

          <div className="flex gap-2">
            {/* Preset selector */}
            <select
              value={currentGraph ? Object.keys(presetGraphs).find(key => presetGraphs[key].graph === currentGraph) || 'custom' : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  handleLoadPreset(e.target.value);
                }
              }}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="custom">Custom Graph</option>
              {Object.entries(presetGraphs).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.name}
                </option>
              ))}
            </select>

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

        {/* Graph description */}
        {currentGraph && (
          <div className="mt-3 text-sm text-gray-600">
            {Object.entries(presetGraphs).find(
              ([, value]) => value.graph === currentGraph
            )?.[1]?.description || 'Custom graph'}
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left side - Graph */}
        <div className="flex-1 relative">
          {currentGraph ? (
            <GraphVisualization
              graphData={currentGraph}
              readOnly={isViewMode}
              onNodeClick={handleNodeClick}
              onNodeEdit={handleNodeEdit}
              direction={direction}
              highlightedNodes={executedPath}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-500 mb-4">No graph loaded</p>
                <select
                  onChange={(e) => e.target.value && handleLoadPreset(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select a preset graph...</option>
                  {Object.entries(presetGraphs).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.name} - {value.description}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Toolbar */}
          {currentGraph && (
            <GraphToolbar
              onLayout={handleLayout}
              onAddNode={isViewMode ? undefined : handleAddNode}
              onClearAll={isViewMode ? undefined : handleClearAll}
              onZoomIn={() => zoomIn()}
              onZoomOut={() => zoomOut()}
              onFitView={() => fitView()}
              readOnly={false}
              isViewMode={isViewMode}
              onViewModeChange={setIsViewMode}
              direction={direction}
            />
          )}

          {/* Node details panel */}
          {showDetailsPanel && selectedNode && (
            <div className="absolute top-4 right-4 bottom-4 w-80 animate-slide-right">
              <button
                onClick={() => setShowDetailsPanel(false)}
                className="absolute top-2 right-2 z-10 p-1 bg-white rounded-full shadow hover:bg-gray-100"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="w-full h-full bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="font-semibold text-gray-900">Node Details</h3>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      Type
                    </label>
                    <p className="text-sm text-gray-900 mt-1">{selectedNode.data.type}</p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      ID
                    </label>
                    <p className="text-sm font-mono text-gray-900 mt-1">{selectedNode.id}</p>
                  </div>
                  {selectedNode.data.args && Object.keys(selectedNode.data.args).length > 0 && (
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">
                        Arguments
                      </label>
                      <pre className="text-xs font-mono bg-gray-50 p-2 rounded mt-1 overflow-x-auto">
                        {JSON.stringify(selectedNode.data.args, null, 2)}
                      </pre>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      Status
                    </label>
                    <div className="mt-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        executedPath.includes(selectedNode.id)
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {executedPath.includes(selectedNode.id) ? 'Executed' : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right side - Execution simulator */}
        <div className="w-96 border-l border-gray-200 bg-white p-4 overflow-y-auto">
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
            <div className="text-center text-gray-500">
              Load a graph to start simulation
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GraphDemoPage() {
  return (
    <ReactFlowProvider>
      <GraphDemoContent />
    </ReactFlowProvider>
  );
}
