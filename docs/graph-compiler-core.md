# Graph-Based Compiler - Core Implementation

## 1. Graph IR Types (`lib/models/graph.ts`)

```typescript
/**
 * Node types for graph-based IR
 */
export type NodeType =
  | "START"
  | "OUTPUT"
  | "HALT"
  | "SEARCH"
  | "READ"
  | "VERIFY"
  | "SUMMARIZE"
  | "BRANCH"
  | "LOOP_START"
  | "PARALLEL"
  | "SWITCH";

/**
 * Graph node representing an operation or control flow
 */
export interface GraphNode {
  id: string;
  type: NodeType;
  args?: Record<string, any>;
  position?: { x: number; y: number };

  // BRANCH specific
  condition?: string;
  true_branch?: string;
  false_branch?: string;

  // LOOP specific
  condition_expression?: string;
  max_iterations?: number;

  // PARALLEL specific
  parallel_branches?: string[][];
  merge_strategy?: "all" | "any" | "first";

  // SWITCH specific
  switch_variable?: string;
  switch_cases?: Record<string, string>;

  // Control flow
  on_success?: string;
  on_failure?: string;
}

/**
 * Edge connecting two nodes
 */
export interface GraphEdge {
  from: string;
  to: string;
  condition?: string;
}

/**
 * Graph structure with nodes and edges
 */
export interface GraphStructure {
  nodes: Record<string, GraphNode>;
  edges: GraphEdge[];
}

/**
 * Complete graph-based IR
 */
export interface GraphIR {
  task_id: string;
  graph: GraphStructure;
  created_at: Date;
  get_node(node_id: string): GraphNode | null;
  get_edges_from(node_id: string): GraphEdge[];
  get_start_node(): GraphNode | null;
  validate(): ValidationResult;
}

/**
 * Graph validation result
 */
export class ValidationResult {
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
}

/**
 * Graph IR implementation
 */
export class GraphIRImpl implements GraphIR {
  constructor(
    public task_id: string,
    public graph: GraphStructure,
    public created_at: Date = new Date()
  ) {}

  get_node(node_id: string): GraphNode | null {
    return this.graph.nodes[node_id] ?? null;
  }

  get_edges_from(node_id: string): GraphEdge[] {
    return this.graph.edges.filter((e) => e.from === node_id);
  }

  get_start_node(): GraphNode | null {
    const startNodes = Object.values(this.graph.nodes).filter((n) => n.type === "START");
    return startNodes[0] ?? null;
  }

  validate(): ValidationResult {
    const result = new ValidationResult(true);
    this._validateStructure(result);
    this._validateNodes(result);
    this._validateEdges(result);
    this._validateControlFlow(result);
    return result;
  }

  private _validateStructure(result: ValidationResult): void {
    if (!this.graph || !this.graph.nodes || !this.graph.edges) {
      result.addError("Graph missing nodes or edges");
    }

    if (!this.graph.nodes || Object.keys(this.graph.nodes).length === 0) {
      result.addError("Graph has no nodes");
    }
  }

  private _validateNodes(result: ValidationResult): void {
    if (!this.graph.nodes) return;

    for (const [nodeId, node] of Object.entries(this.graph.nodes)) {
      if (!node.type) {
        result.addError(`Node ${nodeId} missing type`);
      }

      // Validate BRANCH nodes
      if (node.type === "BRANCH") {
        if (!node.condition) {
          result.addError(`BRANCH node ${nodeId} missing condition`);
        }
        if (!node.true_branch || !node.false_branch) {
          result.addError(`BRANCH node ${nodeId} missing branches`);
        }
      }

      // Validate LOOP nodes
      if (node.type === "LOOP_START") {
        if (!node.condition_expression) {
          result.addError(`LOOP_START node ${nodeId} missing condition`);
        }
      }

      // Validate PARALLEL nodes
      if (node.type === "PARALLEL") {
        if (!node.parallel_branches || node.parallel_branches.length === 0) {
          result.addError(`PARALLEL node ${nodeId} missing branches`);
        }
      }

      // Validate SWITCH nodes
      if (node.type === "SWITCH") {
        if (!node.switch_variable) {
          result.addError(`SWITCH node ${nodeId} missing variable`);
        }
        if (!node.switch_cases || Object.keys(node.switch_cases).length === 0) {
          result.addError(`SWITCH node ${nodeId} missing cases`);
        }
      }

      // Validate operation nodes
      if (["SEARCH", "READ", "VERIFY"].includes(node.type)) {
        if (!node.args || typeof node.args !== "object") {
          result.addError(`Node ${nodeId} missing args`);
        }
      }
    }
  }

  private _validateEdges(result: ValidationResult): void {
    if (!this.graph.edges) return;

    for (const edge of this.graph.edges) {
      if (!edge.from || !edge.to) {
        result.addError(`Edge missing from or to: ${JSON.stringify(edge)}`);
      }

      if (!this.graph.nodes[edge.from]) {
        result.addError(`Edge references non-existent from node: ${edge.from}`);
      }

      if (!this.graph.nodes[edge.to]) {
        result.addError(`Edge references non-existent to node: ${edge.to}`);
      }
    }
  }

  private _validateControlFlow(result: ValidationResult): void {
    const startNode = this.get_start_node();
    if (!startNode) {
      result.addError("Graph has no START node");
    }

    // Check for OUTPUT or HALT
    const terminalNodes = Object.values(this.graph.nodes).filter(
      (n) => n.type === "OUTPUT" || n.type === "HALT"
    );
    if (terminalNodes.length === 0) {
      result.addError("Graph has no OUTPUT or HALT node");
    }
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
      data.graph,
      new Date(data.created_at)
    );
  }
}
```

---

## 2. Graph Compiler (`lib/planner/graph-compiler.ts`)

```typescript
import type { GraphIR } from "../models/graph";
import { GraphIRImpl } from "../models/graph";
import { llmClient } from "../llm/client";
import { graphValidator } from "../validators/graph-validator";

export interface GraphCompileResult {
  graph: GraphIR;
  attempts: number;
  errors: string[];
}

const MAX_RETRY_ATTEMPTS = 3;

export class GraphCompiler {
  async compile(userInput: string, taskId: string): Promise<GraphCompileResult> {
    const errors: string[] = [];
    let attempts = 0;

    while (attempts < MAX_RETRY_ATTEMPTS) {
      attempts++;

      try {
        // Generate graph using LLM
        const graph = await llmClient.generateGraph(userInput, taskId);

        // Validate graph
        const validation = graphValidator.validate(graph);

        if (validation.is_valid) {
          return { graph, attempts, errors: [] };
        }

        errors.push(...validation.errors);

        if (attempts >= MAX_RETRY_ATTEMPTS) {
          return { graph, attempts, errors };
        }

        console.warn(`Graph validation failed (attempt ${attempts}):`, validation.errors);

      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(message);

        if (attempts >= MAX_RETRY_ATTEMPTS) {
          throw new Error(`Failed to compile graph after ${attempts} attempts: ${errors.join("; ")}`);
        }
      }
    }

    throw new Error("Failed to compile graph: Maximum retry attempts exceeded");
  }
}

export const graphCompiler = new GraphCompiler();
```

---

## 3. Graph Validator (`lib/validators/graph-validator.ts`)

```typescript
import type { GraphIR } from "../models/graph";

export class GraphValidator {
  validate(graph: GraphIR): import("../models/graph").ValidationResult {
    // Use built-in validation in GraphIR
    return graph.validate();
  }
}

export const graphValidator = new GraphValidator();
```

---

## 4. Graph Execution Engine (`lib/engine/graph-engine.ts`)

```typescript
import type { GraphIR, GraphNode, GraphEdge } from "../models/graph";

/**
 * Execution context for graph execution
 */
export interface GraphExecutionContext {
  variables: Record<string, any>;
  artifacts: Record<string, any>;
  messages: string[];
  current_node?: string;
  iteration_count?: number;
  loop_stack?: string[];
}

/**
 * Graph execution result
 */
export interface GraphExecutionResult {
  status: "running" | "completed" | "failed" | "paused";
  current_node: string | null;
  context: GraphExecutionContext;
  events: ExecutionEvent[];
}

export interface ExecutionEvent {
  type: string;
  node_id: string;
  timestamp: Date;
  data?: Record<string, any>;
}

/**
 * Graph-based execution engine with support for branching, loops, and parallel execution
 */
export class GraphEngine {
  private eventCallback?: (event: ExecutionEvent) => void;
  private events: ExecutionEvent[] = [];
  private maxIterations: number = 100;

  constructor(eventCallback?: (event: ExecutionEvent) => void) {
    this.eventCallback = eventCallback;
  }

  /**
   * Execute a graph-based IR
   */
  async executeGraph(
    graph: GraphIR,
    initialContext?: Partial<GraphExecutionContext>
  ): Promise<GraphExecutionResult> {
    const context: GraphExecutionContext = {
      variables: initialContext?.variables ?? {},
      artifacts: initialContext?.artifacts ?? {},
      messages: initialContext?.messages ?? [],
      iteration_count: 0,
      loop_stack: [],
    };

    const startNode = graph.get_start_node();
    if (!startNode) {
      throw new Error("Graph has no START node");
    }

    let currentNodeId = startNode.id;
    this.events = [];

    while (currentNodeId && context.iteration_count! < this.maxIterations) {
      const node = graph.get_node(currentNodeId);
      if (!node) {
        throw new Error(`Node not found: ${currentNodeId}`);
      }

      context.current_node = currentNodeId;
      context.iteration_count!++;

      // Execute node based on type
      const result = await this.executeNode(node, context, graph);

      // Determine next node
      currentNodeId = result.next_node;
      context.variables = result.variables;

      // Check if execution should stop
      if (result.status === "completed" || result.status === "failed") {
        return {
          status: result.status,
          current_node: currentNodeId,
          context,
          events: this.events,
        };
      }
    }

    return {
      status: "completed",
      current_node: null,
      context,
      events: this.events,
    };
  }

  /**
   * Execute a single node
   */
  private async executeNode(
    node: GraphNode,
    context: GraphExecutionContext,
    graph: GraphIR
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    this.emitEvent("NODE_STARTED", node.id, { type: node.type });

    try {
      switch (node.type) {
        case "START":
          return await this.executeStart(node, context);

        case "SEARCH":
          return await this.executeSearch(node, context);

        case "READ":
          return await this.executeRead(node, context);

        case "VERIFY":
          return await this.executeVerify(node, context);

        case "SUMMARIZE":
          return await this.executeSummarize(node, context);

        case "BRANCH":
          return await this.executeBranch(node, context);

        case "LOOP_START":
          return await this.executeLoop(node, context, graph);

        case "PARALLEL":
          return await this.executeParallel(node, context);

        case "SWITCH":
          return await this.executeSwitch(node, context);

        case "OUTPUT":
          return await this.executeOutput(node, context);

        case "HALT":
          return await this.executeHalt(node, context);

        default:
          throw new Error(`Unknown node type: ${node.type}`);
      }
    } catch (error) {
      this.emitEvent("NODE_FAILED", node.id, { error: String(error) });
      return {
        next_node: node.on_failure ?? null,
        status: "failed",
        variables: context.variables,
      };
    }
  }

  private async executeStart(
    _node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const edges = this.getOutgoingEdges(_node.id);
    const nextNode = edges[0]?.to ?? null;

    return { next_node: nextNode, status: "running", variables: context.variables };
  }

  private async executeSearch(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const query = node.args?.query;
    if (!query) throw new Error("SEARCH node missing query");

    // Simulate search (replace with actual search)
    const result = `Search results for: ${query}`;
    context.variables[`search_${node.id}`] = result;
    context.artifacts[`search_${node.id}`] = result;

    return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
  }

  private async executeRead(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const sourceId = node.args?.source_id;
    if (!sourceId) throw new Error("READ node missing source_id");

    const source = context.variables[sourceId];
    if (!source) throw new Error(`Source not found: ${sourceId}`);

    context.variables[`read_${node.id}`] = source;
    context.artifacts[`read_${node.id}`] = source;

    return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
  }

  private async executeVerify(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const minSources = node.args?.min_sources ?? 2;
    // Count actual sources (simplified)
    const sourceCount = Object.keys(context.variables).filter(k => k.startsWith('search_')).length;

    const verified = sourceCount >= minSources;
    context.variables.verified = verified;
    context.artifacts.verified = String(verified);

    return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
  }

  private async executeSummarize(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    // Simplified summarization
    const summary = "Summary of content";
    context.variables.summary = summary;
    context.artifacts.summary = summary;

    return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
  }

  private async executeBranch(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const condition = node.condition;
    if (!condition) throw new Error("BRANCH node missing condition");

    // Evaluate condition (simplified)
    const result = this.evaluateCondition(condition, context.variables);
    const nextNodeId = result ? node.true_branch : node.false_branch;

    return { next_node: nextNodeId ?? null, status: "running", variables: context.variables };
  }

  private async executeLoop(
    node: GraphNode,
    context: GraphExecutionContext,
    graph: GraphIR
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const condition = node.condition_expression;
    const maxIter = node.max_iterations ?? 10;

    if (!condition) throw new Error("LOOP node missing condition");

    // Initialize loop counter if needed
    if (!context.variables.loop_iterations) {
      context.variables.loop_iterations = 0;
    }

    const iterations = context.variables.loop_iterations;
    const shouldContinue = this.evaluateCondition(condition, context.variables);

    if (shouldContinue && iterations < maxIter) {
      context.variables.loop_iterations++;
      context.loop_stack?.push(node.id);
      // Loop back - find first node in loop body (simplified)
      return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
    } else {
      // Exit loop
      return { next_node: node.true_branch ?? null, status: "running", variables: context.variables };
    }
  }

  private async executeParallel(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const branches = node.parallel_branches;
    if (!branches || branches.length === 0) throw new Error("PARALLEL node missing branches");

    // Execute branches in parallel
    const promises = branches.map(async (branch) => {
      // Simplified: just execute first node in each branch
      const branchNodeId = branch[0];
      return { branch: branchNodeId, result: `Result from ${branchNodeId}` };
    });

    const results = await Promise.all(promises);

    // Store results
    context.variables.parallel_results = results;
    context.artifacts.parallel_results = JSON.stringify(results);

    return { next_node: node.on_success ?? null, status: "running", variables: context.variables };
  }

  private async executeSwitch(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const variableName = node.switch_variable;
    const cases = node.switch_cases;

    if (!variableName || !cases) throw new Error("SWITCH node missing variable or cases");

    const value = context.variables[variableName];
    const nextNodeId = cases[value] ?? cases.default ?? null;

    return { next_node: nextNodeId, status: "running", variables: context.variables };
  }

  private async executeOutput(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    this.emitEvent("OUTPUT", node.id, { result: context.variables });
    return { next_node: null, status: "completed", variables: context.variables };
  }

  private async executeHalt(
    node: GraphNode,
    context: GraphExecutionContext
  ): Promise<{ next_node: string | null; status: string; variables: Record<string, any> }> {
    const reason = node.args?.reason ?? "Execution halted";
    this.emitEvent("HALT", node.id, { reason });
    return { next_node: null, status: "completed", variables: context.variables };
  }

  /**
   * Evaluate a condition expression (simplified)
   */
  private evaluateCondition(condition: string, variables: Record<string, any>): boolean {
    // Replace variable references
    let expr = condition;
    for (const [key, value] of Object.entries(variables)) {
      const pattern = new RegExp(`\\bvariables\\.${key}\\b`, 'g');
      expr = expr.replace(pattern, JSON.stringify(value));
    }

    try {
      // Unsafe eval - should use a proper expression parser in production
      return new Function(`return ${expr}`)();
    } catch {
      return false;
    }
  }

  /**
   * Get outgoing edges from a node
   */
  private getOutgoingEdges(nodeId: string): GraphEdge[] {
    // This would need access to the graph's edges
    // For now, return empty array
    return [];
  }

  /**
   * Emit an execution event
   */
  private emitEvent(type: string, nodeId: string, data?: Record<string, any>): void {
    const event: ExecutionEvent = {
      type,
      node_id: nodeId,
      timestamp: new Date(),
      data,
    };
    this.events.push(event);
    if (this.eventCallback) {
      this.eventCallback(event);
    }
  }
}

export const graphEngine = new GraphEngine();
```

---

## 5. Updated LLM Client with Graph Generation (`lib/llm/client.ts` - addition)

```typescript
// Add to existing LLMClient class

/**
 * Generate graph-based IR from natural language input.
 */
async generateGraph(userInput: string, taskId: string): Promise<GraphIR> {
  const prompt = await this.loadPrompt("graph-planner.txt").then((p) =>
    p.replace("{input}", userInput)
  );

  const response = await this.client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192, // More tokens for graphs
    messages: [{ role: "user", content: prompt }],
  });

  try {
    let content = response.content[0].type === "text" ? response.content[0].text : "";
    content = content.trim();
    if (content.startsWith("```json")) content = content.slice(7);
    if (content.startsWith("```")) content = content.slice(3);
    if (content.endsWith("```")) content = content.slice(0, -3);
    content = content.trim();

    const graphData = JSON.parse(content);
    graphData.task_id = taskId;

    return new GraphIRImpl(
      graphData.task_id,
      graphData.graph,
      new Date()
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to parse LLM output as Graph: ${message}`);
  }
}
```

---

## 6. Graph Planner Prompt (`lib/llm/prompts/graph-planner.txt`)

```
You are a GRAPH compiler, not a text answer generator.

Convert user request into a GRAPH-BASED execution plan (JSON format).

The graph supports:
- Branching (BRANCH nodes with true/false paths)
- Loops (LOOP_START with conditions)
- Parallel execution (PARALLEL nodes)
- Conditional logic using variables

Graph Schema:
{
  "task_id": "task_id",
  "graph": {
    "nodes": {
      "node_id": {
        "id": "unique_id",
        "type": "NODE_TYPE",
        "args": {"key": "value"},
        "condition": "variables.count > 2",
        "true_branch": "node_a",
        "false_branch": "node_b"
      }
    },
    "edges": [
      {"from": "from_node", "to": "to_node"}
    ]
  }
}

Node Types:
- START: Entry point (no args)
- BRANCH: Conditional branch
  * condition: expression using variables (e.g., "variables.count >= 2")
  * true_branch: node ID for true case
  * false_branch: node ID for false case
- LOOP_START: Loop
  * condition: loop condition (e.g., "variables.attempts < 3")
  * max_iterations: optional max count
  * on_success: next node after loop exits
- PARALLEL: Concurrent execution
  * parallel_branches: array of branch node IDs [[a,b], [c,d]]
  * merge_strategy: "all" | "any" | "first"
- SWITCH: Switch/case
  * switch_variable: variable name to check
  * switch_cases: {"value1": "node1", "value2": "node2", "default": "fallback"}
- SEARCH: Search operation (args: {query: "..."})
- READ: Read operation (args: {source_id: "..."})
- VERIFY: Verify (args: {min_sources: N})
- SUMMARIZE: Summarize (args: {style: "..."})
- OUTPUT: Return result (no args, terminal)
- HALT: Stop execution (args: {reason: "..."})

Variables:
- Use "variables.name" to reference execution state
- Available: variables.count, variables.verified, variables.last_result
- Set by operations: variables.search_X, variables.read_X, variables.summary

Output ONLY valid JSON graph with all required fields.

User Request: {input}
```

---

## Example: Graph IR

```json
{
  "task_id": "task-123",
  "graph": {
    "nodes": {
      "start": {
        "id": "start",
        "type": "START",
        "position": {"x": 100, "y": 100}
      },
      "search1": {
        "id": "search1",
        "type": "SEARCH",
        "args": {"query": "AI trends 2025"},
        "on_success": "check_count",
        "position": {"x": 200, "y": 100}
      },
      "check_count": {
        "id": "check_count",
        "type": "BRANCH",
        "condition": "variables.count < 2",
        "true_branch": "search2",
        "false_branch": "read1",
        "position": {"x": 300, "y": 100}
      },
      "search2": {
        "id": "search2",
        "type": "SEARCH",
        "args": {"query": "AI developments"},
        "on_success": "check_count",
        "position": {"x": 200, "y": 200}
      },
      "read1": {
        "id": "read1",
        "type": "READ",
        "args": {"source_id": "search1"},
        "on_success": "verify1",
        "position": {"x": 400, "y": 100}
      },
      "verify1": {
        "id": "verify1",
        "type": "VERIFY",
        "args": {"min_sources": 2},
        "on_success": "summarize1",
        "position": {"x": 500, "y": 100}
      },
      "summarize1": {
        "id": "summarize1",
        "type": "SUMMARIZE",
        "args": {"style": "concise"},
        "on_success": "end",
        "position": {"x": 600, "y": 100}
      },
      "end": {
        "id": "end",
        "type": "OUTPUT",
        "position": {"x": 700, "y": 100}
      }
    },
    "edges": [
      {"from": "start", "to": "search1"},
      {"from": "search1", "to": "check_count"},
      {"from": "check_count", "to": "search2", "condition": "true"},
      {"from": "check_count", "to": "read1", "condition": "false"},
      {"from": "search2", "to": "check_count"},
      {"from": "read1", "to": "verify1"},
      {"from": "verify1", "to": "summarize1"},
      {"from": "summarize1", "to": "end"}
    ]
  }
}
```

## Visualization Example

Using React Flow, the graph would render as:

```
┌─────┐
│START│
└──┬──┘
   │
   ▼
┌─────────┐
│ SEARCH  │ ◄────┐ (loop back)
└────┬────┘      │
     │          │
     ▼          │
┌─────────────┐ │
│  BRANCH    │ │
│ count < 2 ? │ │
└──┬──────┬──┘ │
   │true  │false
   ▼      │
┌─────────┐│
│ SEARCH  ││
└────┬────┘│
     │     │
     └─────┘
       │
       ▼
┌─────────┐
│   READ  │
└────┬────┘
     │
     ▼
┌─────────┐
│ VERIFY  │
└────┬────┘
     │
     ▼
┌──────────┐
│SUMMARIZE │
└────┬─────┘
     │
     ▼
┌────────┐
│OUTPUT │
└───────┘
```

## Integration Steps

1. Create `lib/models/graph.ts` with graph IR types
2. Update `lib/llm/client.ts` to add `generateGraph()` method
3. Create `lib/planner/graph-compiler.ts`
4. Create `lib/engine/graph-engine.ts` for execution
5. Create `lib/llm/prompts/graph-planner.txt`
6. Update `TaskService` to use `graphCompiler` instead of `planCompiler`
7. Create visualization UI using React Flow
