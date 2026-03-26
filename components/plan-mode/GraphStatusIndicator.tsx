/**
 * GraphStatusIndicator - Shows node count, edge count, last update, and variables.
 */

import React from "react";
import type { GraphStructure } from "@/lib/models";

interface GraphStatusIndicatorProps {
  graph: GraphStructure;
  variables: Record<string, any>;
  lastUpdated?: Date | null;
}

export default function GraphStatusIndicator({
  graph,
  variables,
  lastUpdated,
}: GraphStatusIndicatorProps) {
  const nodeCount = Object.keys(graph.nodes).length;
  const edgeCount = graph.edges.length;
  const variableCount = Object.keys(variables).length;

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Graph Status
      </h3>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 dark:text-gray-400">Nodes</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{nodeCount}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 dark:text-gray-400">Edges</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{edgeCount}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 dark:text-gray-400">Variables</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{variableCount}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-gray-500 dark:text-gray-400">Last Update</span>
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
            {lastUpdated
              ? new Date(lastUpdated).toLocaleTimeString()
              : "Never"}
          </span>
        </div>
      </div>

      {variableCount > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
            Variables
          </h4>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {Object.entries(variables).map(([key, value]) => (
              <div
                key={key}
                className="flex items-center justify-between text-xs"
              >
                <span className="text-gray-700 dark:text-gray-300 font-mono">
                  {key}
                </span>
                <span className="text-gray-900 dark:text-gray-100 font-mono truncate max-w-[150px]">
                  {typeof value === "object"
                    ? JSON.stringify(value)
                    : String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {nodeCount > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
            Node Types
          </h4>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {Object.entries(
              Object.values(graph.nodes).reduce((acc, node) => {
                acc[node.type] = (acc[node.type] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            )
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([type, count]) => (
                <div
                  key={type}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-gray-700 dark:text-gray-300">
                    {type}
                  </span>
                  <span className="text-gray-900 dark:text-gray-100 font-semibold">
                    {count}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
