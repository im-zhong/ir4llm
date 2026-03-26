/**
 * Main graph visualization component using React Flow.
 * Renders interactive execution graphs with zoom, pan, and node interactions.
 */

'use client';

import React, { useCallback, useEffect, useState, useRef, useImperativeHandle, forwardRef } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  EdgeChange,
  NodeChange,
  MarkerType,
  BackgroundVariant,
  ReactFlowInstance,
} from 'reactflow';

export interface GraphVisualizationRef {
  fitView: (options?: { padding?: number; duration?: number }) => void;
}
import 'reactflow/dist/style.css';

import { GraphStructure } from '@/lib/models/graph';
import { useGraphLayout } from './useGraphLayout';
import { nodeTypes } from './nodeTypes';

const edgeOptions = {
  animated: true,
  type: 'smoothstep',
  style: { stroke: '#94a3b8', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
};

interface GraphVisualizationProps {
  graphData?: GraphStructure;
  readOnly?: boolean;
  onNodeClick?: (node: Node) => void;
  onNodeEdit?: (node: Node, newData: any) => void;
  onNodesChange?: (changes: NodeChange[]) => void;
  onEdgesChange?: (changes: EdgeChange[]) => void;
  onConnect?: (connection: Connection) => void;
  direction?: 'TB' | 'LR';
  highlightedNodes?: string[];
  autoUpdateLayout?: boolean;
  animatedUpdates?: boolean;
  highlightRecentChanges?: boolean;
}

const GraphVisualizationComponent = forwardRef<GraphVisualizationRef, GraphVisualizationProps>(
  function GraphVisualization({
    graphData,
    readOnly = false,
    onNodeClick,
    onNodeEdit,
    onNodesChange,
    onEdgesChange,
    onConnect,
    direction = 'TB',
    highlightedNodes = [],
    autoUpdateLayout = true,
    animatedUpdates = true,
    highlightRecentChanges = false,
  }: GraphVisualizationProps, ref) {
    const { getLayoutedElements } = useGraphLayout();
    const reactFlowInstance = useRef<ReactFlowInstance<Node, Edge> | null>(null);
    const previousGraphData = useRef<GraphStructure | undefined>(undefined);
    const recentChangesRef = useRef<Set<string>>(new Set());

    // Expose fitView method via ref
    useImperativeHandle(ref, () => ({
      fitView: (options) => {
        reactFlowInstance.current?.fitView(options);
      },
    }));

  // Convert GraphStructure to React Flow format
  const graphToReactFlow = useCallback(
    (graph: GraphStructure): { nodes: Node[]; edges: Edge[] } => {
      const nodes: Node[] = Object.entries(graph.nodes).map(([id, node]) => {
        const isHighlighted = highlightedNodes.includes(id);
        const isRecent = highlightRecentChanges && recentChangesRef.current.has(id);

        return {
          id,
          type: node.type,
          position: node.position || { x: 0, y: 0 },
          data: {
            ...node,
            status: isHighlighted ? 'running' : 'pending',
          },
          className: isRecent ? 'recent-change' : '',
          animated: animatedUpdates && isHighlighted,
        };
      });

      const edges: Edge[] = graph.edges.map((edge, index) => ({
        id: `e${edge.from}-${edge.to}-${index}`,
        source: edge.from,
        target: edge.to,
        label: edge.label || edge.condition,
        labelStyle: { fill: '#64748b', fontSize: 11, fontWeight: 500 },
        labelBgStyle: { fill: '#f1f5f9', fillOpacity: 0.8 },
        ...edgeOptions,
        animated: animatedUpdates,
      }));

      return { nodes, edges };
    },
    [highlightedNodes, animatedUpdates, highlightRecentChanges]
  );

  // Initialize empty state and sync from graphData
  const [nodes, setNodes, onNodesChangeInternal] = useNodesState([]);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState([]);

  useEffect(() => {
    if (graphData) {
      // Detect recent changes if highlightRecentChanges is enabled
      if (highlightRecentChanges && previousGraphData.current) {
        const currentNodes = new Set(Object.keys(graphData.nodes));
        const previousNodes = new Set(Object.keys(previousGraphData.current.nodes));

        // Newly added nodes
        currentNodes.forEach(nodeId => {
          if (!previousNodes.has(nodeId)) {
            recentChangesRef.current.add(nodeId);
          }
        });

        // Clear recent changes after a delay
        setTimeout(() => {
          recentChangesRef.current.clear();
        }, 5000);
      }

      const { nodes: flowNodes, edges: flowEdges } = graphToReactFlow(graphData);

      if (autoUpdateLayout) {
        const { nodes: layoutedNodes } = getLayoutedElements(flowNodes, flowEdges, direction);
        setNodes(layoutedNodes);
      } else {
        setNodes(flowNodes);
      }

      setEdges(flowEdges);
      previousGraphData.current = graphData;
    }
  }, [graphData, graphToReactFlow, getLayoutedElements, direction, autoUpdateLayout, highlightRecentChanges]);

  const onConnectCallback = useCallback(
    (connection: Connection) => {
      const newEdge = {
        ...connection,
        ...edgeOptions,
        id: `e${connection.source}-${connection.target}-${Date.now()}`,
      };
      setEdges((eds) => addEdge(newEdge, eds));
      onConnect?.(connection);
    },
    [setEdges, onConnect]
  );

  const onNodesChangeCallback = useCallback(
    (changes: NodeChange[]) => {
      onNodesChangeInternal(changes);
      onNodesChange?.(changes);
    },
    [onNodesChangeInternal, onNodesChange]
  );

  const onEdgesChangeCallback = useCallback(
    (changes: EdgeChange[]) => {
      onEdgesChangeInternal(changes);
      onEdgesChange?.(changes);
    },
    [onEdgesChangeInternal, onEdgesChange]
  );

  const onNodeClickCallback = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      onNodeClick?.(node);
    },
    [onNodeClick]
  );

  return (
    <div className="w-full h-full bg-white dark:bg-gray-900">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onInit={(instance) => {
          reactFlowInstance.current = instance;
        }}
        onNodesChange={readOnly ? undefined : onNodesChangeCallback}
        onEdgesChange={readOnly ? undefined : onEdgesChangeCallback}
        onConnect={readOnly ? undefined : onConnectCallback}
        onNodeClick={onNodeClickCallback}
        nodeTypes={nodeTypes}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        elementsSelectable={true}
        fitView
        attributionPosition="bottom-left"
      >
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            if (highlightedNodes.includes(node.id)) return '#3b82f6';
            switch (node.type) {
              case 'START':
                return '#22c55e';
              case 'HALT':
                return '#ef4444';
              case 'BRANCH':
                return '#f59e0b';
              case 'LOOP_START':
                return '#8b5cf6';
              case 'PARALLEL':
                return '#06b6d4';
              case 'SWITCH':
                return '#6366f1';
              default:
                return '#e2e8f0';
            }
          }}
          nodeStrokeWidth={2}
          zoomable
          pannable
        />
      </ReactFlow>
    </div>
  );
});

GraphVisualizationComponent.displayName = 'GraphVisualization';

export default GraphVisualizationComponent;
