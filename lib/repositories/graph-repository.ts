/**
 * Graph repository for graph persistence.
 */

import { eq } from "drizzle-orm";
import { db } from "../db";
import { graphs } from "../db/schema";
import type { Graph as GraphModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { GraphIR } from "../models/graph";
import { GraphIRImpl } from "../models/graph";

/**
 * Convert domain Graph to database model.
 */
function graphToDatabase(graph: GraphIR): GraphModel {
  return {
    task_id: graph.task_id,
    nodes: graph.graph.nodes,
    edges: graph.graph.edges,
    created_at: graph.created_at.toISOString(),
  };
}

/**
 * Convert database Graph model to domain model.
 */
function graphToDomain(graph: GraphModel): GraphIR {
  return new GraphIRImpl(
    graph.task_id,
    {
      nodes: graph.nodes,
      edges: graph.edges,
    },
    new Date(graph.created_at)
  );
}

/**
 * Repository for graph-related operations.
 */
export class GraphRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Save a graph.
   */
  saveGraph(graph: GraphIR): GraphIR {
    const dbGraph = graphToDatabase(graph);
    this.db
      .insert(graphs)
      .values(dbGraph)
      .onConflictDoUpdate({
        target: graphs.task_id,
        set: {
          nodes: dbGraph.nodes,
          edges: dbGraph.edges,
        },
      })
      .run();
    return graph;
  }

  /**
   * Get a graph by task ID.
   */
  getGraph(taskId: string): GraphIR | null {
    const result = this.db.select().from(graphs).where(eq(graphs.task_id, taskId)).get();
    return result ? graphToDomain(result) : null;
  }

  /**
   * Delete a graph.
   */
  deleteGraph(taskId: string): boolean {
    const result = this.db.delete(graphs).where(eq(graphs.task_id, taskId)).run();
    return result.changes > 0;
  }
}

// Export singleton instance
export const graphRepository = new GraphRepository(db);
