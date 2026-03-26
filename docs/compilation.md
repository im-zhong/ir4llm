# Compilation Phase Documentation

## Overview

The compilation phase transforms natural language user input into a structured, validated execution plan (IR - Instruction Representation). This is the critical first step in the IR4LLM pipeline that shifts from "natural language probability" to "deterministic execution".

## Architecture

```
User Input (Natural Language)
         ↓
    ┌─────────────┐
    │  LLM Client │  ← Uses Anthropic Claude Sonnet 4.6
    └─────────────┘
         ↓
    ┌─────────────┐
    │   Compiler  │  ← PlanCompiler with retry logic
    └─────────────┘
         ↓
    ┌─────────────┐
    │  Validator  │  ← Pure code-based validation
    └─────────────┘
         ↓
Valid IR Plan (JSON)
```

## Components

### 1. LLM Client (`lib/llm/client.ts`)

Responsible for generating raw plans from natural language using the Anthropic API.

**Key Method:**
```typescript
async generatePlan(userInput: string, taskId: string): Promise<Plan>
```

**Process:**
1. Loads the planner prompt template from `lib/llm/prompts/planner.txt`
2. Replaces `{input}` placeholder with user input
3. Calls Claude Sonnet 4.6 with max_tokens=4096
4. Parses JSON response (handles markdown code blocks)
5. Returns a `Plan` object with `task_id` set

**Prompt Template** (`lib/llm/prompts/planner.txt`):
- Explicitly tells LLM it's a "compiler, not an answer generator"
- Enforces critical rules:
  - Each step must have unique ID
  - READ must reference SEARCH step ID
  - HALT must be last step
  - OUTPUT must not have on_success/on_failure
  - Control flow references must be valid
- Defines the instruction set with examples
- Requires strict JSON output

### 2. Plan Compiler (`lib/planner/compiler.ts`)

Orchestrates the compilation process with validation and retry logic.

**Class:** `PlanCompiler`

**Key Method:**
```typescript
async compile(userInput: string, taskId: string): Promise<CompileResult>
```

**Interface:**
```typescript
interface CompileResult {
  plan: Plan;
  attempts: number;
  errors: string[];
}
```

**Process:**
1. Retry loop (max 3 attempts)
2. For each attempt:
   - Call `llmClient.generatePlan()`
   - Call `planValidator.validate()`
   - If valid → return result
   - If invalid → collect errors
3. If all attempts fail → return plan with errors (allows execution to proceed for debugging)

**Current Limitations:**
- Does NOT feed validation errors back to LLM for retry
- Simply retries the same prompt multiple times
- Could be improved with error-informed retry

### 3. Plan Validator (`lib/validators/plan-validator.ts`)

Pure code-based validation - **no LLM involvement**. This is a key design principle.

**Class:** `PlanValidator`

**Key Method:**
```typescript
validate(plan: Plan): ValidationResult
```

**Interface:**
```typescript
class ValidationResult {
  is_valid: boolean;
  errors: string[];
}
```

**Validation Checks:**

#### A. Schema Validation
- Plan has required fields (`task_id`, `steps`)
- Each step has `id`, `op`, `args`
- Args is an object

#### B. Action Validation
- Operation is in allowed set: SEARCH, READ, VERIFY, SUMMARIZE, OUTPUT, HALT
- Required arguments present:
  - SEARCH: `query`
  - READ: `source_id`
  - VERIFY: `min_sources`
  - HALT: `reason`

#### C. Ordering Validation
- Last step is OUTPUT or HALT
- VERIFY comes after at least one READ
- HALT has no steps after it

#### D. Dependency Validation
- READ's `source_id` references an existing SEARCH step ID
- Ensures data flow is valid

#### E. Control Flow Validation
- `on_success` and `on_failure` reference existing step IDs
- OUTPUT and HALT don't have successors

## Instruction Set

The compilation phase defines a minimal instruction set for reliable execution:

| Operation | Args | Purpose | Control Flow |
|-----------|-------|---------|--------------|
| `SEARCH` | `{query: str}` | Search for information | on_success, on_failure |
| `READ` | `{source_id: str}` | Read from SEARCH result | on_success, on_failure |
| `VERIFY` | `{min_sources: int}` | Verify constraint satisfaction | on_success, on_failure |
| `SUMMARIZE` | `{style: str}` | Summarize content | on_success, on_failure |
| `OUTPUT` | `{}` | Return final result | None (terminal) |
| `HALT` | `{reason: str}` | Stop execution | None (terminal) |

## Data Models

### Plan (`lib/models/plan.ts`)

```typescript
interface Plan {
  task_id: string;
  steps: Step[];
  created_at: Date;

  get_step(step_id: string): Step | null;
  get_first_step(): Step | null;
}

interface Step {
  id: string;
  op: OperationType;
  args: Record<string, any>;
  on_success?: string | null;
  on_failure?: string | null;
}

type OperationType = "SEARCH" | "READ" | "VERIFY" | "SUMMARIZE" | "OUTPUT" | "HALT";
```

## Integration with Task Service

The compilation phase is integrated into `TaskService.createTask()`:

```typescript
async createTask(userInput: string, constraints?: Record<string, any>): Promise<Task> {
  // 1. Create task and initial state
  const taskId = randomUUID();
  // ... save task, state, emit TASK_CREATED event

  // 2. Compile plan (this is where compilation happens!)
  const compileResult = await planCompiler.compile(userInput, taskId);
  taskRepository.savePlan(compileResult.plan);

  // 3. Emit PLAN_COMPILED event
  const planEvent = new EventImpl(
    randomUUID(),
    taskId,
    "PLAN_COMPILED",
    { steps_count: compileResult.plan.steps.length, attempts: compileResult.attempts }
  );
  eventRepository.createEvent(planEvent);

  return task;
}
```

## Compilation Flow

1. **User submits request** → POST /api/tasks
2. **TaskService.createTask()** is called
3. **PlanCompiler.compile()** executes:
   - LLM generates plan
   - Validator checks plan
   - Retry if needed
4. **Plan is saved** to repository
5. **PLAN_COMPILED event** is emitted
6. **Task is ready** for execution

## Current State & Limitations

### Working Features
✅ LLM-based plan generation
✅ Pure code validation
✅ Retry mechanism (simple)
✅ Error collection
✅ Event emission for tracking

### Known Limitations
❌ **No error feedback to LLM** - Validation errors are logged but not fed back
❌ **Simple retry** - Same prompt, no adaptive retry
❌ **No constraints support** - Constraints passed to createTask but not used in compilation
❌ **No plan optimization** - Plans are used as-is
❌ **No type system** - No static typing of variables/data flow

### Potential Improvements
1. **Error-informed retry** - Feed validation errors back to LLM
2. **Constraint-aware compilation** - Use constraints to guide plan generation
3. **Plan optimization** - Merge redundant steps, prune dead code
4. **Static analysis** - Type checking, data flow analysis
5. **Multi-pass compilation** - Analysis → transformation → validation

## Example Compilation

**Input:**
```
"Summarize AI trends based on at least 2 sources"
```

**Generated Plan:**
```json
{
  "task_id": "abc-123",
  "steps": [
    {
      "id": "step_1",
      "op": "SEARCH",
      "args": {"query": "AI trends 2025"},
      "on_success": "step_2",
      "on_failure": "step_5"
    },
    {
      "id": "step_2",
      "op": "READ",
      "args": {"source_id": "step_1"},
      "on_success": "step_3",
      "on_failure": "step_5"
    },
    {
      "id": "step_3",
      "op": "VERIFY",
      "args": {"min_sources": 2},
      "on_success": "step_4",
      "on_failure": "step_5"
    },
    {
      "id": "step_4",
      "op": "SUMMARIZE",
      "args": {"style": "concise"},
      "on_success": "step_6",
      "on_failure": "step_5"
    },
    {
      "id": "step_5",
      "op": "HALT",
      "args": {"reason": "Insufficient sources"},
      "on_success": null,
      "on_failure": null
    },
    {
      "id": "step_6",
      "op": "OUTPUT",
      "args": {}
    }
  ]
}
```

**Validation Result:**
- ✅ Schema valid
- ✅ Actions valid
- ✅ Ordering valid (VERIFY after READ, OUTPUT last)
- ✅ Dependencies valid (READ references SEARCH)
- ✅ Control flow valid

## Testing

The compilation phase has unit tests in `lib/__tests__/unit/validators.test.ts`.

To test compilation:
1. Create a task via API
2. Check the `PLAN_COMPILED` event
3. Inspect the generated plan
4. Verify validation results
