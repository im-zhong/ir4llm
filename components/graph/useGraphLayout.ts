/**
 * Custom hook implementing dagre auto-layout for graph visualization.
 * Converts React Flow nodes and edges to a hierarchical layout.
 */

import { useCallback } from 'react';
import dagre from 'dagre';
import type { Node, Edge } from 'reactflow';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 200;
const nodeHeight = 100;

export function useGraphLayout() {
  const getLayoutedElements = useCallback(
    (nodes: Node[], edges: Edge[], direction = 'TB') => {
      dagreGraph.setGraph({ rankdir: direction, nodesep: 50, ranksep: 100 });

      // Add nodes to dagre graph
      nodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
      });

      // Add edges to dagre graph
      edges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
      });

      // Calculate positions
      dagre.layout(dagreGraph);

      // Apply positions to nodes
      const layoutedNodes = nodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        const position = {
          x: nodeWithPosition.x - nodeWidth / 2,
          y: nodeWithPosition.y - nodeHeight / 2,
        };

        return { ...node, position };
      });

      return { nodes: layoutedNodes, edges };
    },
    []
  );

  return { getLayoutedElements };
}
