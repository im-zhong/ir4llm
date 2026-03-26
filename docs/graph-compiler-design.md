# Graph-Based Compiler Design

## Motivation

Current compilation produces a **linear step-by-step plan**. We need to evolve to a **graph-based IR** that supports:
- ✅ Branching (if/else, switch)
- ✅ Loops (while, for, repeat)
- ✅ Concurrency (parallel execution)
- ✅ Complex control flow

## Graph IR Structure

### Core Concept: Nodes + Edges

Instead of a `steps: []` array, we use a graph with:
- **Nodes**: Operations (SEARCH, READ, etc.) + Control nodes (BRANCH, LOOP, PARALLEL)
- **Edges**: Connections between nodes with conditions

### JSON Schema

```json
{
  "task_id": "abc-123",
  "graph": {
    "nodes": {
      "start": {
        "type": "START",
        "position": {"x": 100, "y": 100}
      },
      "search1": {
        "type": "SEARCH",
        "args": {"query": "AI trends"},
        "position": {"x": 200, "y": 100}
      },
      "check_more": {
        "type": "BRANCH",
        "condition": "verified < min_sources",
        "true_branch": "search2",
        "false_branch": "summarize",
        "position": {"x": 300, "y": 100}
      },
      "search2": {
        "type": "SEARCH",
        "args": {"query": "AI trends 2025"},
        "position": {"x": 200, "y": 200}
      },
      "summarize": {
        "type": "SUMMARIZE",
        "args": {"style": "concise"},
        "position": {"x": 400, "y": 100}
      },
      "end": {
        "type": "OUTPUT",
        "position": {"x": 500, "y": 100}
      }
    },
    "edges": [
      {"from": "start", "to": "search1"},
      {"from": "search1", "to": "check_more"},
      {"from": "check_more", "to": "search2", "condition": "true"},
      {"from": "check_more", "to": "summarize", "condition": "false"},
      {"from": "search2", "to": "check_more"},
      {"from": "summarize", "to": "end"}
    ]
  }
}
```

## Node Types

### 1. Control Flow Nodes

#### START
```json
{
  "type": "START"
}
```
Entry point of the graph.

#### BRANCH (If/Else)
```json
{
  "type": "BRANCH",
  "condition": "variables.count > 2",
  "true_branch": "node_a",
  "false_branch": "node_b"
}
```
Conditional branching.

#### LOOP (While/Repeat)
```json
{
  "type": "LOOP_START",
  "condition": "variables.attempts < 3",
  "body": ["search1", "verify1"],
  "next": "end"
}
```
Repeated execution.

#### PARALLEL (Concurrency)
```json
{
  "type": "PARALLEL",
  "branches": [
    ["search_a", "read_a"],
    ["search_b", "read_b"],
    ["search_c", "read_c"]
  ],
  "merge": "aggregate"
}
```
Execute multiple paths concurrently.

### 2. Operation Nodes

Standard IR operations:
- `SEARCH`, `READ`, `VERIFY`, `SUMMARIZE`, `OUTPUT`, `HALT`

```json
{
  "type": "SEARCH",
  "args": {"query": "..."},
  "on_success": "next_node",
  "on_failure": "error_node"
}
```

## Advanced Patterns

### Pattern 1: Conditional Execution (If/Else)

```json
{
  "nodes": {
    "check_condition": {
      "type": "BRANCH",
      "condition": "variables.source_count >= 2",
      "true_branch": "proceed",
      "false_branch": "fetch_more"
    },
    "fetch_more": {
      "type": "SEARCH",
      "args": {"query": "alternative sources"}
    },
    "proceed": {
      "type": "READ"
    }
  }
}
```

### Pattern 2: Retry Loop

```json
{
  "nodes": {
    "loop_start": {
      "type": "LOOP_START",
      "condition": "variables.attempts < 3",
      "max_iterations": 3
    },
    "attempt": {
      "type": "SEARCH"
    },
    "check_success": {
      "type": "BRANCH",
      "condition": "variables.last_success",
      "true_branch": "loop_end",
      "false_branch": "loop_start"
    },
    "loop_end": {
      "type": "SUMMARIZE"
    }
  }
}
```

### Pattern 3: Parallel Search

```json
{
  "nodes": {
    "parallel_search": {
      "type": "PARALLEL",
      "branches": [
        ["search1", "read1"],
        ["search2", "read2"],
        ["search3", "read3"]
      ],
      "merge_strategy": "all"
    },
    "search1": {"type": "SEARCH", "args": {"query": "AI trends"}},
    "search2": {"type": "SEARCH", "args": {"query": "AI developments"}},
    "search3": {"type": "SEARCH", "args": {"query": "AI breakthroughs"}},
    "aggregate": {
      "type": "VERIFY",
      "args": {"min_sources": 3}
    }
  }
}
```

### Pattern 4: Switch/Case

```json
{
  "nodes": {
    "switch": {
      "type": "SWITCH",
      "variable": "variables.source_type",
      "cases": {
        "news": "process_news",
        "paper": "process_paper",
        "blog": "process_blog",
        "default": "process_unknown"
      }
    },
    "process_news": {"type": "READ"},
    "process_paper": {"type": "READ"},
    "process_blog": {"type": "READ"}
  }
}
```

## TypeScript Types

```typescript
// Node types
type NodeType = "START" | "OUTPUT" | "HALT"
  | "SEARCH" | "READ" | "VERIFY" | "SUMMARIZE"
  | "BRANCH" | "LOOP_START" | "PARALLEL" | "SWITCH";

interface GraphNode {
  id: string;
  type: NodeType;
  args?: Record<string, any>;
  position?: { x: number; y: number };

  // BRANCH specific
  condition?: string;
  true_branch?: string;
  false_branch?: string;

  // LOOP specific
  max_iterations?: number;

  // PARALLEL specific
  branches?: string[][];
  merge_strategy?: "all" | "any" | "first";

  // SWITCH specific
  variable?: string;
  cases?: Record<string, string>;

  // Control flow
  on_success?: string;
  on_failure?: string;
}

interface GraphEdge {
  from: string;
  to: string;
  condition?: string;
}

interface GraphIR {
  task_id: string;
  graph: {
    nodes: Record<string, GraphNode>;
    edges: GraphEdge[];
  };
}
```

## LLM Prompt (Updated)

```
You are a compiler. Convert user request into a GRAPH-BASED execution plan.

The graph supports:
- Branching (BRANCH nodes with true/false paths)
- Loops (LOOP_START with conditions)
- Parallel execution (PARALLEL nodes)
- Conditional logic

Graph Structure:
{
  "nodes": {
    "node_id": {
      "type": "NODE_TYPE",
      "args": {...},
      "condition": "expression using variables",
      "true_branch": "node_id",
      "false_branch": "node_id"
    }
  },
  "edges": [
    {"from": "from_node", "to": "to_node"}
  ]
}

Node Types:
- START: Entry point
- BRANCH: Conditional branch (condition, true_branch, false_branch)
- LOOP_START: Loop (condition, max_iterations)
- PARALLEL: Parallel execution (branches[], merge_strategy)
- SWITCH: Switch/case (variable, cases{})
- SEARCH, READ, VERIFY, SUMMARIZE: Operations
- OUTPUT: Return result
- HALT: Stop execution

Variables:
- Use "variables.name" to reference state
- "variables.count", "variables.verified", "variables.last_result", etc.

Output ONLY valid JSON graph.

User Request: {input}
```

## Visualization

The graph can be visualized using:
1. **React Flow** - For the web UI
2. **D3.js** - Custom graph rendering
3. **Cytoscape.js** - Graph visualization library

Example visualization:
```
    ┌─────┐
    │START│
    └──┬──┘
       │
       ▼
   ┌───────┐
   │SEARCH │
   └───┬───┘
       │
       ▼
  ┌─────────┐
  │ BRANCH  │ ← count >= 2 ?
  │ condition│
  └─┬─────┬─┘
    │true │false
    ▼     ▼
┌─────┐ ┌─────────┐
│READ │ │  SEARCH  │
└──┬──┘ └────┬────┘
   │         │
   │         └──►◄──┐ (loop back)
   └────►◄─┘     │
                │
                ▼
           ┌─────────┐
           │ OUTPUT  │
           └─────────┘
```

## Implementation Roadmap

### Phase 1: Core Graph Structure
1. Define TypeScript types for graph IR
2. Update LLM prompt for graph generation
3. Implement graph parser/validator

### Phase 2: Control Flow Execution
1. Implement graph traversal engine
2. Handle BRANCH nodes (conditional execution)
3. Handle LOOP nodes (iteration)

### Phase 3: Parallel Execution
1. Implement PARALLEL node handling
2. Add concurrent task execution
3. Implement merge strategies

### Phase 4: Visualization
1. Build graph visualization UI
2. Interactive node inspection
3. Real-time execution tracking

### Phase 5: Advanced Features
1. SWITCH/case support
2. Nested loops
3. Error recovery with branches
4. Dynamic node creation
