/**
 * Graph validation - pure code-based validation without LLM.
 */

import type { GraphIR, GraphNode, NodeType } from "../models/graph";

/**
 * Validation result with success flag and error messages.
 */
export class GraphValidationResult {
  is_valid: boolean;
  errors: string[];

  constructor(isValid: boolean = true, errors: string[] = []) {
    this.is_valid = isValid;
    this.errors = errors;
  }

  addError(error: string): void {
    this.errors.push(error);
    this.is_valid = false;
  }

  merge(other: GraphValidationResult): void {
    if (!other.is_valid) {
      this.is_valid = false;
      this.errors.push(...other.errors);
    }
  }
}

/**
 * Valid operation types.
 */
const VALID_OPS = new Set<NodeType>([
  "START",
  "BRANCH",
  "LOOP_START",
  "PARALLEL",
  "SWITCH",
  "SEARCH",
  "READ",
  "VERIFY",
  "SUMMARIZE",
  "OUTPUT",
  "HALT",
  "CHAT",
]);

/**
 * Validates graph structure and legality - pure code only.
 */
export class GraphValidator {
  private static readonly MAX_ITERATIONS = 1000;

  /**
   * Run all validation checks on a graph.
   */
  validate(graph: GraphIR): GraphValidationResult {
    const result = new GraphValidationResult(true);

    // Run all validations
    this._validateStructure(graph, result);
    this._validateNodes(graph, result);
    this._validateEdges(graph, result);
    this._validateControlFlow(graph, result);
    this._validateDependencies(graph, result);
    this._validateReachability(graph, result);
    this._validateNoCycles(graph, result);

    return result;
  }

  /**
   * Validate basic graph structure.
   */
  private _validateStructure(graph: GraphIR, result: GraphValidationResult): void {
    // Check that graph has required fields
    if (!graph.task_id) {
      result.addError("Graph missing task_id");
    }

    if (!graph.graph || !graph.graph.nodes) {
      result.addError("Graph missing nodes");
      return;
    }

    if (!graph.graph.edges || !Array.isArray(graph.graph.edges)) {
      result.addError("Graph missing or invalid edges array");
      return;
    }

    // Check that nodes object is not empty
    if (Object.keys(graph.graph.nodes).length === 0) {
      result.addError("Graph has no nodes");
    }
  }

  /**
   * Validate all nodes.
   */
  private _validateNodes(graph: GraphIR, result: GraphValidationResult): void {
    for (const [nodeId, node] of Object.entries(graph.graph.nodes)) {
      // Validate node ID
      if (!node.id) {
        result.addError(`Node missing id`);
        continue;
      }

      // Validate node type
      if (!VALID_OPS.has(node.type)) {
        result.addError(
          `Node ${node.id} has invalid type '${node.type}'. ` +
            `Valid types: ${Array.from(VALID_OPS).join(", ")}`
        );
      }

      // Type-specific validation
      this._validateNodeByType(nodeId, node, result);
    }
  }

  /**
   * Validate node based on its type.
   */
  private _validateNodeByType(
    nodeId: string,
    node: GraphNode,
    result: GraphValidationResult
  ): void {
    switch (node.type) {
      case "START":
        // START should have no control flow (edges define this)
        if (node.on_success || node.on_failure) {
          result.addError(
            `Node ${nodeId} (START) should not have on_success/on_failure`
          );
        }
        break;

      case "BRANCH":
        if (!node.condition) {
          result.addError(`Node ${nodeId} (BRANCH) missing condition`);
        }
        if (!node.true_branch) {
          result.addError(`Node ${nodeId} (BRANCH) missing true_branch`);
        }
        if (!node.false_branch) {
          result.addError(`Node ${nodeId} (BRANCH) missing false_branch`);
        }
        break;

      case "LOOP_START":
        if (!node.condition_expression) {
          result.addError(
            `Node ${nodeId} (LOOP_START) missing condition_expression`
          );
        }
        if (
          !node.max_iterations ||
          node.max_iterations <= 0 ||
          node.max_iterations > GraphValidator.MAX_ITERATIONS
        ) {
          result.addError(
            `Node ${nodeId} (LOOP_START) max_iterations must be between 1 and ${GraphValidator.MAX_ITERATIONS}`
          );
        }
        break;

      case "PARALLEL":
        if (!node.parallel_branches || node.parallel_branches.length === 0) {
          result.addError(`Node ${nodeId} (PARALLEL) has no branches`);
        }
        if (
          !node.merge_strategy ||
          !["all", "any", "first"].includes(node.merge_strategy)
        ) {
          result.addError(
            `Node ${nodeId} (PARALLEL) merge_strategy must be 'all', 'any', or 'first'`
          );
        }
        break;

      case "SWITCH":
        if (!node.switch_variable) {
          result.addError(`Node ${nodeId} (SWITCH) missing switch_variable`);
        }
        if (!node.switch_cases || Object.keys(node.switch_cases).length === 0) {
          result.addError(`Node ${nodeId} (SWITCH) has no cases`);
        }
        break;

      case "SEARCH":
        if (!node.args || !node.args.query) {
          result.addError(`Node ${nodeId} (SEARCH) missing required arg 'query'`);
        }
        break;

      case "READ":
        if (!node.args || !node.args.source_id) {
          result.addError(`Node ${nodeId} (READ) missing required arg 'source_id'`);
        }
        break;

      case "VERIFY":
        if (!node.args || node.args.min_sources === undefined) {
          result.addError(
            `Node ${nodeId} (VERIFY) missing required arg 'min_sources'`
          );
        }
        break;

      case "CHAT":
        if (!node.args || !node.args.prompt) {
          result.addError(`Node ${nodeId} (CHAT) missing required arg 'prompt'`);
        }
        break;

      case "TOOL":
        if (!node.args || !node.args.tool_type) {
          result.addError(`Node ${nodeId} (TOOL) missing required arg 'tool_type'`);
        }
        if (!node.args || !node.args.tool_definition) {
          result.addError(`Node ${nodeId} (TOOL) missing required arg 'tool_definition'`);
        }
        // Validate tool_type is allowed
        const allowedToolTypes = ["cli", "code", "api", "file_ops"];
        if (node.args?.tool_type && !allowedToolTypes.includes(node.args.tool_type)) {
          result.addError(`Node ${nodeId} (TOOL) has invalid tool_type '${node.args.tool_type}'. Allowed: ${allowedToolTypes.join(", ")}`);
        }
        break;

      case "HALT":
        if (!node.args || !node.args.reason) {
          result.addError(`Node ${nodeId} (HALT) missing required arg 'reason'`);
        }
        // HALT should have no successors
        if (node.on_success || node.on_failure) {
          result.addError(
            `Node ${nodeId} (HALT) should not have on_success/on_failure`
          );
        }
        break;

      case "OUTPUT":
        // OUTPUT should have no successors
        if (node.on_success || node.on_failure) {
          result.addError(
            `Node ${nodeId} (OUTPUT) should not have on_success/on_failure`
          );
        }
        break;
    }
  }

  /**
   * Validate edges.
   */
  private _validateEdges(graph: GraphIR, result: GraphValidationResult): void {
    const nodeIds = new Set(Object.keys(graph.graph.nodes));

    // Check that all edges reference valid nodes
    for (const edge of graph.graph.edges) {
      if (!nodeIds.has(edge.from)) {
        result.addError(
          `Edge references unknown source node '${edge.from}'`
        );
      }
      if (!nodeIds.has(edge.to)) {
        result.addError(
          `Edge references unknown target node '${edge.to}'`
        );
      }
    }

    // Check that START node has outgoing edges
    const startNode = graph.get_start_node();
    if (startNode) {
      const startOutgoing = graph.get_edges_from(startNode.id);
      if (startOutgoing.length === 0) {
        result.addError(`START node '${startNode.id}' has no outgoing edges`);
      }
    }
  }

  /**
   * Validate control flow references.
   */
  private _validateControlFlow(graph: GraphIR, result: GraphValidationResult): void {
    const nodeIds = new Set(Object.keys(graph.graph.nodes));

    for (const [nodeId, node] of Object.entries(graph.graph.nodes)) {
      // Validate on_success reference
      if (node.on_success && !nodeIds.has(node.on_success)) {
        result.addError(
          `Node ${nodeId} on_success references unknown node '${node.on_success}'`
        );
      }

      // Validate on_failure reference
      if (node.on_failure && !nodeIds.has(node.on_failure)) {
        result.addError(
          `Node ${nodeId} on_failure references unknown node '${node.on_failure}'`
        );
      }

      // Validate BRANCH branches
      if (node.type === "BRANCH") {
        if (node.true_branch && !nodeIds.has(node.true_branch)) {
          result.addError(
            `Node ${nodeId} true_branch references unknown node '${node.true_branch}'`
          );
        }
        if (node.false_branch && !nodeIds.has(node.false_branch)) {
          result.addError(
            `Node ${nodeId} false_branch references unknown node '${node.false_branch}'`
          );
        }
      }

      // Validate SWITCH cases
      if (node.type === "SWITCH" && node.switch_cases) {
        for (const [caseValue, targetNode] of Object.entries(node.switch_cases)) {
          if (!nodeIds.has(targetNode)) {
            result.addError(
              `Node ${nodeId} switch case '${caseValue}' references unknown node '${targetNode}'`
            );
          }
        }
      }
    }
  }

  /**
   * Validate that READ steps reference existing SEARCH results.
   */
  private _validateDependencies(graph: GraphIR, result: GraphValidationResult): void {
    const searchNodes = new Set<string>();

    // Track SEARCH operations
    for (const node of Object.values(graph.graph.nodes)) {
      if (node.type === "SEARCH") {
        searchNodes.add(node.id);
      }
    }

    // Validate READ operations
    for (const node of Object.values(graph.graph.nodes)) {
      if (node.type === "READ") {
        const sourceId = node.args?.source_id;
        if (sourceId && !searchNodes.has(sourceId)) {
          result.addError(
            `Node ${node.id} (READ) references source_id '${sourceId}' ` +
              `which is not a valid SEARCH node ID`
          );
        }
      }
    }
  }

  /**
   * Validate that all nodes are reachable from START.
   */
  private _validateReachability(graph: GraphIR, result: GraphValidationResult): void {
    const startNode = graph.get_start_node();
    if (!startNode) {
      return; // Already caught in structure validation
    }

    // Build adjacency list
    const adjacency: Record<string, string[]> = {};
    for (const edge of graph.graph.edges) {
      if (!adjacency[edge.from]) {
        adjacency[edge.from] = [];
      }
      adjacency[edge.from].push(edge.to);
    }

    // Add control flow references
    for (const node of Object.values(graph.graph.nodes)) {
      const successors: string[] = [];
      if (node.on_success) successors.push(node.on_success);
      if (node.on_failure) successors.push(node.on_failure);
      if (node.type === "BRANCH") {
        if (node.true_branch) successors.push(node.true_branch);
        if (node.false_branch) successors.push(node.false_branch);
      }
      if (node.type === "SWITCH" && node.switch_cases) {
        for (const target of Object.values(node.switch_cases)) {
          successors.push(target);
        }
      }

      if (successors.length > 0) {
        adjacency[node.id] = [...(adjacency[node.id] || []), ...successors];
      }
    }

    // BFS to find all reachable nodes
    const reachable = new Set<string>();
    const queue: string[] = [startNode.id];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);
      reachable.add(current);

      for (const neighbor of adjacency[current] || []) {
        if (!visited.has(neighbor)) {
          queue.push(neighbor);
        }
      }
    }

    // Check for unreachable nodes (except OUTPUT/HALT which can be terminal)
    for (const nodeId of Object.keys(graph.graph.nodes)) {
      const node = graph.graph.nodes[nodeId];
      if (!reachable.has(nodeId) && node.type !== "OUTPUT" && node.type !== "HALT") {
        result.addError(`Node ${nodeId} is unreachable from START`);
      }
    }
  }

  /**
   * Validate no infinite loops (cycles not in LOOP nodes).
   */
  private _validateNoCycles(graph: GraphIR, result: GraphValidationResult): void {
    const startNode = graph.get_start_node();
    if (!startNode) return;

    // Build adjacency list (excluding edges from LOOP nodes)
    const adjacency: Record<string, string[]> = {};
    const loopNodes = new Set<string>();

    for (const node of Object.values(graph.graph.nodes)) {
      if (node.type === "LOOP_START") {
        loopNodes.add(node.id);
      }

      const successors: string[] = [];
      if (node.on_success) successors.push(node.on_success);
      if (node.on_failure) successors.push(node.on_failure);
      if (node.type === "BRANCH") {
        if (node.true_branch) successors.push(node.true_branch);
        if (node.false_branch) successors.push(node.false_branch);
      }
      if (node.type === "SWITCH" && node.switch_cases) {
        for (const target of Object.values(node.switch_cases)) {
          successors.push(target);
        }
      }

      adjacency[node.id] = successors;
    }

    // Add graph edges (excluding from LOOP nodes)
    for (const edge of graph.graph.edges) {
      if (!loopNodes.has(edge.from)) {
        if (!adjacency[edge.from]) {
          adjacency[edge.from] = [];
        }
        adjacency[edge.from].push(edge.to);
      }
    }

    // Detect cycles using DFS
    const WHITE = 0;
    const GRAY = 1;
    const BLACK = 2;
    const color: Record<string, number> = {};
    for (const nodeId of Object.keys(graph.graph.nodes)) {
      color[nodeId] = WHITE;
    }

    const hasCycle = (nodeId: string, path: string[]): boolean => {
      color[nodeId] = GRAY;
      path.push(nodeId);

      for (const neighbor of adjacency[nodeId] || []) {
        if (color[neighbor] === GRAY) {
          // Found a cycle
          const cycleStart = path.indexOf(neighbor);
          const cycle = path.slice(cycleStart).concat(neighbor);
          result.addError(
            `Cycle detected: ${cycle.join(" -> ")} (use LOOP node for intentional loops)`
          );
          return true;
        }
        if (color[neighbor] === WHITE) {
          if (hasCycle(neighbor, path)) {
            return true;
          }
        }
      }

      path.pop();
      color[nodeId] = BLACK;
      return false;
    };

    // Check for cycles from each node
    for (const nodeId of Object.keys(graph.graph.nodes)) {
      if (color[nodeId] === WHITE) {
        if (hasCycle(nodeId, [])) {
          result.is_valid = false;
          break;
        }
      }
    }
  }
}

// Export singleton instance
export const graphValidator = new GraphValidator();
