/**
 * Main graph visualization component using React Flow.
 * Renders interactive execution graphs with zoom, pan, and node interactions.
 */

'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
} from 'reactflow';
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
}

export default function GraphVisualization({
  graphData,
  readOnly = false,
  onNodeClick,
  onNodeEdit,
  onNodesChange,
  onEdgesChange,
  onConnect,
  direction = 'TB',
  highlightedNodes = [],
}: GraphVisualizationProps) {
  const { getLayoutedElements } = useGraphLayout();

  // Convert GraphStructure to React Flow format
  const graphToReactFlow = useCallback(
    (graph: GraphStructure): { nodes: Node[]; edges: Edge[] } => {
      const nodes: Node[] = Object.entries(graph.nodes).map(([id, node]) => ({
        id,
        type: node.type,
        position: node.position || { x: 0, y: 0 },
        data: {
          ...node,
          status: highlightedNodes.includes(id) ? 'running' : 'pending',
        },
      }));

      const edges: Edge[] = graph.edges.map((edge, index) => ({
        id: `e${edge.from}-${edge.to}-${index}`,
        source: edge.from,
        target: edge.to,
        label: edge.label || edge.condition,
        labelStyle: { fill: '#64748b', fontSize: 11, fontWeight: 500 },
        labelBgStyle: { fill: '#f1f5f9', fillOpacity: 0.8 },
        ...edgeOptions,
      }));

      return { nodes, edges };
    },
    [highlightedNodes]
  );

  // Initialize nodes and edges from graphData
  const [initialNodes, setInitialNodes] = useState<Node[]>([]);
  const [initialEdges, setInitialEdges] = useState<Edge[]>([]);

  useEffect(() => {
    if (graphData) {
      const { nodes, edges } = graphToReactFlow(graphData);
      const { nodes: layoutedNodes } = getLayoutedElements(nodes, edges, direction);
      setInitialNodes(layoutedNodes);
      setInitialEdges(edges);
    }
  }, [graphData, graphToReactFlow, getLayoutedElements, direction]);

  const [nodes, setNodes, onNodesChangeInternal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState(initialEdges);

  // Re-layout when direction changes
  useEffect(() => {
    if (nodes.length > 0) {
      const { nodes: layoutedNodes } = getLayoutedElements(nodes, edges, direction);
      setNodes(layoutedNodes);
    }
  }, [direction, nodes, edges, getLayoutedElements, setNodes]);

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
}
