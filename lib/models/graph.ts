/**
 * Graph IR models for graph-based execution plans.
 */

/**
 * Node types for graph-based execution.
 */
export type NodeType =
  | "START"
  | "BRANCH"
  | "LOOP_START"
  | "PARALLEL"
  | "SWITCH"
  | "SEARCH"
  | "READ"
  | "VERIFY"
  | "SUMMARIZE"
  | "OUTPUT"
  | "HALT"
  | "CHAT"
  | "SKILL"
  | "TOOL"
  | "CALL";

/**
 * Position for visualization (optional).
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Graph node representing an operation or control flow point.
 */
export interface GraphNode {
  id: string;
  type: NodeType;
  args?: Record<string, any>;
  position?: Position;

  // Default control flow (backward compatibility)
  on_success?: string;
  on_failure?: string;

  // BRANCH-specific fields
  condition?: string;
  true_branch?: string;
  false_branch?: string;

  // LOOP-specific fields
  condition_expression?: string;
  max_iterations?: number;

  // PARALLEL-specific fields
  parallel_branches?: string[][];
  merge_strategy?: "all" | "any" | "first";

  // SWITCH-specific fields
  switch_variable?: string;
  switch_cases?: Record<string, string>;
}

/**
 * Graph edge representing control flow.
 */
export interface GraphEdge {
  from: string;
  to: string;
  condition?: string;
  label?: string;
}

/**
 * Graph structure containing nodes and edges.
 */
export interface GraphStructure {
  nodes: Record<string, GraphNode>;
  edges: GraphEdge[];
}

/**
 * Graph IR interface.
 */
export interface GraphIR {
  task_id: string;
  graph: GraphStructure;
  created_at: Date;

  get_node(id: string): GraphNode | null;
  get_edges_from(id: string): GraphEdge[];
  get_edges_to(id: string): GraphEdge[];
  get_start_node(): GraphNode | null;
}

/**
 * Graph IR implementation.
 */
export class GraphIRImpl implements GraphIR {
  constructor(
    public task_id: string,
    public graph: GraphStructure,
    public created_at: Date = new Date()
  ) {}

  get_node(id: string): GraphNode | null {
    return this.graph.nodes[id] ?? null;
  }

  get_edges_from(id: string): GraphEdge[] {
    return this.graph.edges.filter((e) => e.from === id);
  }

  get_edges_to(id: string): GraphEdge[] {
    return this.graph.edges.filter((e) => e.to === id);
  }

  get_start_node(): GraphNode | null {
    for (const node of Object.values(this.graph.nodes)) {
      if (node.type === "START") {
        return node;
      }
    }
    return null;
  }

  toJSON(): Record<string, any> {
    return {
      task_id: this.task_id,
      graph: this.graph,
      created_at: this.created_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): GraphIRImpl {
    return new GraphIRImpl(
      data.task_id,
      {
        nodes: data.graph.nodes,
        edges: data.graph.edges,
      },
      new Date(data.created_at)
    );
  }
}

/**
 * Graph execution context.
 */
export interface GraphExecutionContext {
  variables: Record<string, any>;
  artifacts: Record<string, string>;
  messages: string[];
  current_node: string | null;
  iteration_count: number;
  loop_stack: string[];
}

/**
 * Graph execution result.
 */
export interface GraphExecutionResult {
  status: "completed" | "failed" | "paused";
  current_node: string | null;
  context: GraphExecutionContext;
  events: GraphEvent[];
}

/**
 * Graph execution event.
 */
export interface GraphEvent {
  event_type:
    | "node_started"
    | "node_completed"
    | "branch_taken"
    | "loop_iteration"
    | "parallel_started"
    | "parallel_completed"
    | "switch_case"
    | "TASK_COMPLETED";
  node_id: string;
  timestamp: Date;
  data?: Record<string, any>;
}
