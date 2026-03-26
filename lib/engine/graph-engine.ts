/**
 * Graph execution engine for graph-based task execution.
 */

import { randomUUID } from "crypto";

import type {
  GraphIR,
  GraphNode,
  GraphExecutionContext,
  GraphExecutionResult,
  GraphEvent,
} from "../models/graph";
import { dispatcher } from "./dispatcher";

/**
 * Maximum iterations to prevent infinite execution.
 */
const MAX_ITERATIONS = 1000;

/**
 * Graph execution engine with support for branching, loops, and parallel execution.
 */
export class GraphEngine {
  private events: GraphEvent[] = [];

  /**
   * Execute a task through the graph.
   */
  async executeGraph(
    graph: GraphIR,
    initialContext?: Partial<GraphExecutionContext>
  ): Promise<GraphExecutionResult> {
    const context: GraphExecutionContext = {
      variables: initialContext?.variables ?? {},
      artifacts: initialContext?.artifacts ?? {},
      messages: initialContext?.messages ?? [],
      current_node: null,
      iteration_count: 0,
      loop_stack: [],
    };

    const startNode = graph.get_start_node();
    if (!startNode) {
      return {
        status: "failed",
        current_node: null,
        context,
        events: this.events,
      };
    }

    let currentNodeId: string | null = startNode.id;

    while (
      currentNodeId &&
      context.iteration_count < MAX_ITERATIONS
    ) {
      const node = graph.get_node(currentNodeId);
      if (!node) {
        break;
      }

      context.current_node = currentNodeId;

      // Execute node based on type
      const result = await this.executeNode(node, context, graph);

      // Determine next node
      currentNodeId = result.next_node;
      context.variables = result.variables;

      if (result.status === "completed" || result.status === "failed") {
        break;
      }

      context.iteration_count++;
    }

    return {
      status: currentNodeId === null ? "completed" : "failed",
      current_node: context.current_node,
      context,
      events: this.events,
    };
  }

  /**
   * Execute a single node.
   */
  private async executeNode(
    node: GraphNode,
    context: GraphExecutionContext,
    graph: GraphIR
  ): Promise<{
    next_node: string | null;
    status: "running" | "completed" | "failed";
    variables: Record<string, any>;
  }> {
    this.emitEvent("node_started", node.id, { type: node.type });

    try {
      let nextNode: string | null = null;

      switch (node.type) {
        case "START":
          nextNode = this.executeStart(node, context, graph);
          break;

        case "BRANCH":
          nextNode = await this.executeBranch(node, context);
          break;

        case "LOOP_START":
          nextNode = await this.executeLoop(node, context, graph);
          break;

        case "PARALLEL":
          nextNode = await this.executeParallel(node, context);
          break;

        case "SWITCH":
          nextNode = await this.executeSwitch(node, context);
          break;

        case "SEARCH":
          nextNode = await this.executeOperation(node, context);
          break;

        case "READ":
          nextNode = await this.executeOperation(node, context);
          break;

        case "VERIFY":
          nextNode = await this.executeOperation(node, context);
          break;

        case "SUMMARIZE":
          nextNode = await this.executeOperation(node, context);
          break;

        case "CHAT":
          nextNode = await this.executeOperation(node, context);
          break;

        case "TOOL":
          nextNode = await this.executeOperation(node, context);
          break;

        case "CALL":
          nextNode = await this.executeOperation(node, context);
          break;

        case "OUTPUT":
          nextNode = await this.executeOutput(node, context);
          break;

        case "HALT":
          nextNode = await this.executeHalt(node, context);
          break;

        default:
          throw new Error(`Unknown node type: ${node.type}`);
      }

      this.emitEvent("node_completed", node.id, { type: node.type });

      return {
        next_node: nextNode,
        status: nextNode === null ? "completed" : "running",
        variables: context.variables,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error executing node ${node.id}:`, message);

      // Try on_failure fallback
      if (node.on_failure) {
        return {
          next_node: node.on_failure,
          status: "running",
          variables: context.variables,
        };
      }

      return {
        next_node: null,
        status: "failed",
        variables: context.variables,
      };
    }
  }

  /**
   * Execute START node.
   */
  private executeStart(
    node: GraphNode,
    context: GraphExecutionContext,
    graph: GraphIR
  ): string | null {
    const outgoingEdges = graph.get_edges_from(node.id);
    if (outgoingEdges.length > 0) {
      return outgoingEdges[0].to;
    }
    return node.on_success ?? null;
  }

  /**
   * Execute BRANCH node (if/else).
   */
  private async executeBranch(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    const condition = node.condition;
    if (!condition) {
      throw new Error("BRANCH node missing condition");
    }

    const result = this.evaluateCondition(condition, context.variables);
    const nextNodeId = result ? node.true_branch : node.false_branch;
    const direction = result ? "true" : "false";

    this.emitEvent("branch_taken", node.id, {
      direction,
      reason: `Condition "${condition}" evaluated to ${result}`,
    });

    return nextNodeId ?? node.on_success ?? null;
  }

  /**
   * Execute LOOP_START node (while loop).
   */
  private async executeLoop(
    node: GraphNode,
    context: GraphExecutionContext,
    graph: GraphIR
  ): Promise<string | null> {
    if (!context.variables.loop_iterations) {
      context.variables.loop_iterations = 0;
    }

    const iterations = context.variables.loop_iterations;
    const maxIterations = node.max_iterations ?? 10;

    this.emitEvent("loop_iteration", node.id, {
      iteration: iterations,
      max: maxIterations,
    });

    // Check loop condition
    if (iterations >= maxIterations) {
      // Max iterations reached, exit loop
      return node.true_branch ?? node.on_success ?? null;
    }

    const conditionExpression = node.condition_expression;
    if (!conditionExpression) {
      throw new Error("LOOP_START node missing condition_expression");
    }

    const shouldContinue = this.evaluateCondition(
      conditionExpression,
      context.variables
    );

    if (shouldContinue) {
      // Continue loop
      context.variables.loop_iterations++;
      context.loop_stack?.push(node.id);
      return node.on_success ?? null;
    } else {
      // Exit loop
      return node.true_branch ?? node.on_success ?? null;
    }
  }

  /**
   * Execute PARALLEL node (concurrent execution).
   */
  private async executeParallel(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    const branches = node.parallel_branches ?? [];
    const branchCount = branches.length;

    this.emitEvent("parallel_started", node.id, { branch_count: branchCount });

    const results: Array<{ branch: string; result: any }> = [];

    // Execute branches concurrently
    const promises = branches.map(async (branch) => {
      // For simplicity, we'll just execute the first node in each branch
      // In a full implementation, this would execute the entire subgraph
      const branchNodeId = branch[0];
      return {
        branch: branchNodeId,
        result: `Result from ${branchNodeId}`,
      };
    });

    const branchResults = await Promise.all(promises);
    results.push(...branchResults);

    // Store results in context
    context.variables.parallel_results = results;

    this.emitEvent("parallel_completed", node.id, { results_count: results.length });

    return node.on_success ?? null;
  }

  /**
   * Execute SWITCH node (case statement).
   */
  private async executeSwitch(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    const variableName = node.switch_variable;
    if (!variableName) {
      throw new Error("SWITCH node missing switch_variable");
    }

    const cases = node.switch_cases ?? {};
    const variableValue = this.getVariableValue(variableName, context.variables);

    this.emitEvent("switch_case", node.id, {
      variable: variableName,
      value: variableValue,
    });

    // Find matching case
    const matchedNodeId = cases[variableValue] ?? node.on_success;

    return matchedNodeId ?? null;
  }

  /**
   * Execute operation node (SEARCH, READ, VERIFY, SUMMARIZE, CHAT).
   */
  private async executeOperation(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    // Create a step-like object for the dispatcher
    const step = {
      id: node.id,
      op: node.type as any, // Cast to any since we know this will be a valid operation type
      args: node.args ?? {},
      on_success: node.on_success,
      on_failure: node.on_failure,
    };

    // Execute the operation
    const result = await dispatcher.dispatch(step, context);

    // Apply result to context
    this.applyResult(context, node, result);

    return node.on_success ?? null;
  }

  /**
   * Execute OUTPUT node.
   */
  private async executeOutput(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    // Output doesn't need to do anything special
    // Just mark as completed
    return null; // null means execution completed
  }

  /**
   * Execute HALT node.
   */
  private async executeHalt(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<string | null> {
    const reason = node.args?.reason ?? "Execution halted";
    context.variables.halt_reason = reason;
    context.artifacts.halt_reason = reason;

    return null; // null means execution completed
  }

  /**
   * Apply operation result to context.
   */
  private applyResult(
    context: GraphExecutionContext,
    node: GraphNode,
    result: any
  ): void {
    switch (node.type) {
      case "SEARCH":
        context.variables[`search_${node.id}`] = result;
        context.variables.search_count = (context.variables.search_count ?? 0) + 1;
        context.artifacts[`search_${node.id}`] = JSON.stringify(result).substring(0, 500);
        break;

      case "READ":
        context.variables[`read_${node.id}`] = result;
        context.artifacts[`read_${node.id}`] = (result.content || "").substring(0, 500);
        break;

      case "VERIFY":
        context.variables.verified = result;
        context.artifacts.verified = String(result);
        break;

      case "SUMMARIZE":
        context.variables.summary = result;
        context.artifacts.summary = result.substring(0, 500);
        break;

      case "CHAT":
        context.variables[`chat_${node.id}`] = result;
        context.artifacts[`chat_${node.id}`] = (result as string).substring(0, 500);
        break;

      case "TOOL":
        context.variables[`tool_${node.id}`] = result;
        context.artifacts[`tool_${node.id}`] = JSON.stringify(result).substring(0, 500);
        break;

      case "CALL":
        // Store CALL result with custom variable name if provided
        const callResultVar = (result.result_variable as string) ||
                             (node.args?.result_variable as string) ||
                             `call_${node.id}`;
        context.variables[callResultVar] = result;
        context.artifacts[callResultVar] = JSON.stringify(result).substring(0, 500);
        // Store events if available
        if (result.events && Array.isArray(result.events)) {
          context.messages.push(
            `[CALL ${node.id}] Sub-task ${result.sub_task_id} completed in ${result.execution_time}ms`
          );
        }
        // Merge child artifacts (prefixed)
        if (result.child_artifacts && typeof result.child_artifacts === "object") {
          for (const [key, value] of Object.entries(result.child_artifacts)) {
            context.artifacts[`call_${callResultVar}_${key}`] = String(value).substring(0, 500);
          }
        }
        // Merge child messages (prefixed)
        if (result.child_messages && Array.isArray(result.child_messages)) {
          for (const message of result.child_messages) {
            context.messages.push(`[SUBTASK ${result.sub_task_id}] ${message}`);
          }
        }
        break;
    }
  }

  /**
   * Evaluate a condition expression.
   */
  private evaluateCondition(
    condition: string,
    variables: Record<string, any>
  ): boolean {
    // Replace "variables.X" with actual values
    let expr = condition;
    for (const [key, value] of Object.entries(variables)) {
      const variableRef = `variables.${key}`;
      if (expr.includes(variableRef)) {
        const valueStr = typeof value === "string" ? `"${value}"` : String(value);
        expr = expr.replace(
          new RegExp(`\\bvariables\\.${key}\\b`, "g"),
          valueStr
        );
      }
    }

    // Safe evaluation of boolean expressions
    try {
      // Handle simple comparisons
      if (expr.includes(">=")) {
        const [left, right] = expr.split(">=").map((s) => s.trim());
        return Number(this.getVariableValue(left, variables)) >=
          Number(this.getVariableValue(right, variables));
      }
      if (expr.includes("<=")) {
        const [left, right] = expr.split("<=").map((s) => s.trim());
        return Number(this.getVariableValue(left, variables)) <=
          Number(this.getVariableValue(right, variables));
      }
      if (expr.includes(">")) {
        const [left, right] = expr.split(">").map((s) => s.trim());
        return Number(this.getVariableValue(left, variables)) >
          Number(this.getVariableValue(right, variables));
      }
      if (expr.includes("<")) {
        const [left, right] = expr.split("<").map((s) => s.trim());
        return Number(this.getVariableValue(left, variables)) <
          Number(this.getVariableValue(right, variables));
      }
      if (expr.includes("==")) {
        const [left, right] = expr.split("==").map((s) => s.trim());
        return this.getVariableValue(left, variables) ===
          this.getVariableValue(right, variables);
      }
      if (expr.includes("!=")) {
        const [left, right] = expr.split("!=").map((s) => s.trim());
        return this.getVariableValue(left, variables) !==
          this.getVariableValue(right, variables);
      }

      // Handle logical operators
      if (expr.includes("&&")) {
        const parts = expr.split("&&").map((s) => s.trim());
        return parts.every((part) => this.evaluateCondition(part, variables));
      }
      if (expr.includes("||")) {
        const parts = expr.split("||").map((s) => s.trim());
        return parts.some((part) => this.evaluateCondition(part, variables));
      }

      // Handle simple boolean values
      if (expr === "true") return true;
      if (expr === "false") return false;

      // Handle ! operator
      if (expr.startsWith("!")) {
        return !this.evaluateCondition(expr.slice(1).trim(), variables);
      }

      // Default: try to evaluate as JavaScript
      // eslint-disable-next-line no-new-func
      return new Function(`return ${expr}`)();
    } catch (error) {
      console.error(`Error evaluating condition: ${expr}`, error);
      return false;
    }
  }

  /**
   * Get variable value from context.
   */
  private getVariableValue(
    ref: string,
    variables: Record<string, any>
  ): any {
    if (ref.startsWith("variables.")) {
      const key = ref.slice("variables.".length);
      return variables[key];
    }
    // Try to parse as number
    const num = Number(ref);
    if (!isNaN(num)) return num;
    // Try to parse as boolean
    if (ref === "true") return true;
    if (ref === "false") return false;
    // Return as string (remove quotes if present)
    if (ref.startsWith('"') && ref.endsWith('"')) {
      return ref.slice(1, -1);
    }
    return ref;
  }

  /**
   * Emit a graph execution event.
   */
  private emitEvent(
    eventType: GraphEvent["event_type"],
    nodeId: string,
    data?: Record<string, any>
  ): void {
    const event: GraphEvent = {
      event_type: eventType,
      node_id: nodeId,
      timestamp: new Date(),
      data,
    };

    this.events.push(event);
  }
}

// Export singleton instance
export const graphEngine = new GraphEngine();
