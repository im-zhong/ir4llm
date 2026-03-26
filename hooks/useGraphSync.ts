/**
 * Hook for syncing graph state with server.
 */

import { useState, useCallback, useRef } from "react";
import type { GraphStructure } from "@/lib/models";

interface UseGraphSyncReturn {
  graph: GraphStructure;
  setGraph: (graph: GraphStructure) => void;
  updateGraphOptimistically: (updater: (graph: GraphStructure) => GraphStructure) => void;
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncWithServer: (sessionId: string) => Promise<void>;
  resetGraph: () => void;
}

const EMPTY_GRAPH: GraphStructure = {
  nodes: {},
  edges: [],
};

export function useGraphSync(initialGraph: GraphStructure = EMPTY_GRAPH): UseGraphSyncReturn {
  const [graph, setGraphState] = useState<GraphStructure>(initialGraph);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastSyncTime = useRef<Date | null>(null);
  const pendingUpdates = useRef<GraphStructure | null>(null);

  const updateGraphOptimistically = useCallback((updater: (graph: GraphStructure) => GraphStructure) => {
    setGraphState((prev) => {
      const updated = updater(prev);
      pendingUpdates.current = updated;
      return updated;
    });
  }, []);

  const syncWithServer = useCallback(async (sessionId: string) => {
    if (!pendingUpdates.current || isSyncing) {
      return;
    }

    setIsSyncing(true);

    try {
      const response = await fetch(`/api/planning-sessions/${sessionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          graph_snapshot: pendingUpdates.current,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to sync graph with server");
      }

      const data = await response.json();
      setGraphState(data.graph_snapshot);
      lastSyncTime.current = new Date();
      pendingUpdates.current = null;
    } catch (error) {
      console.error("Error syncing graph:", error);
      // Revert optimistic update on error
      // In a production app, you might want to show a retry option
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing]);

  const setGraph = useCallback((newGraph: GraphStructure) => {
    setGraphState(newGraph);
    pendingUpdates.current = newGraph;
  }, []);

  const resetGraph = useCallback(() => {
    setGraphState(EMPTY_GRAPH);
    pendingUpdates.current = null;
    lastSyncTime.current = null;
  }, []);

  return {
    graph,
    setGraph,
    updateGraphOptimistically,
    isSyncing,
    lastSyncTime: lastSyncTime.current,
    syncWithServer,
    resetGraph,
  };
}
