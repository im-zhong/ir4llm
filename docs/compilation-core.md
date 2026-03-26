# Compilation Phase - Core Code

## 1. Prompt Template (`lib/llm/prompts/planner.txt`)

```
You are a compiler, not an answer generator.

Convert user request into a step-by-step execution plan (JSON format).

CRITICAL RULES:
1. Each step MUST have a unique "id" (e.g., "step_1", "step_2")
2. READ(source_id: str) MUST reference a SEARCH step's "id" from earlier in steps array
3. HALT MUST be LAST step in steps array
4. OUTPUT MUST NOT have "on_success" or "on_failure" fields
5. on_success and on_failure MUST reference existing step "id" values

Instruction Set:
- SEARCH(query: str) → Search for information, args: {"query": "search text"}
- READ(source_id: str) → Read from a SEARCH result, args: {"source_id": "step_X"} (must reference a SEARCH step id)
- VERIFY(min_sources: int) → Verify minimum source count, args: {"min_sources": 2}
- SUMMARIZE(style: str) → Summarize findings, args: {"style": "concise"}
- OUTPUT() → Return final result, args: {} (no on_success/on_failure)
- HALT(reason: str) → Stop execution, args: {"reason": "why stopped"} (MUST be last step)

Output ONLY valid JSON with this schema:
{
  "task_id": "task_id_placeholder",
  "steps": [
    {
      "id": "step_1",
      "op": "SEARCH",
      "args": {"query": "example search query"},
      "on_success": "step_2",
      "on_failure": "step_4"
    },
    {
      "id": "step_2",
      "op": "READ",
      "args": {"source_id": "step_1"},
      "on_success": "step_3",
      "on_failure": "step_4"
    },
    {
      "id": "step_3",
      "op": "OUTPUT",
      "args": {}
    },
    {
      "id": "step_4",
      "op": "HALT",
      "args": {"reason": "Search failed"},
      "on_success": null,
      "on_failure": null
    }
  ]
}

User Request: {input}
```

---

## 2. LLM Client (`lib/llm/client.ts`)

```typescript
import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import type { Plan } from "../models";
import { PlanImpl } from "../models";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class LLMClient {
  private client: Anthropic;
  private promptsDir: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_AUTH_TOKEN || "";
    const baseUrl = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";

    this.client = new Anthropic({ apiKey, baseURL: baseUrl });
    this.promptsDir = join(__dirname, "prompts");
  }

  async generatePlan(userInput: string, taskId: string): Promise<Plan> {
    // Load and customize prompt
    const prompt = await this.loadPrompt("planner.txt").then((p) =>
      p.replace("{input}", userInput)
    );

    // Call Claude Sonnet 4.6
    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });

    // Parse JSON from response (handle markdown code blocks)
    let content = response.content[0].type === "text" ? response.content[0].text : "";
    content = content.trim();
    if (content.startsWith("```json")) content = content.slice(7);
    if (content.startsWith("```")) content = content.slice(3);
    if (content.endsWith("```")) content = content.slice(0, -3);
    content = content.trim();

    // Create Plan object
    const planData = JSON.parse(content);
    planData.task_id = taskId;

    return new PlanImpl(
      planData.task_id,
      planData.steps.map((s: any) => ({
        id: s.id,
        op: s.op,
        args: s.args,
        on_success: s.on_success,
        on_failure: s.on_failure,
      })),
      new Date()
    );
  }

  private async loadPrompt(filename: string): Promise<string> {
    const promptPath = join(this.promptsDir, filename);
    return await readFile(promptPath, "utf-8");
  }
}

export const llmClient = new LLMClient();
```

---

## 3. Plan Compiler (`lib/planner/compiler.ts`)

```typescript
import type { Plan } from "../models";
import { PlanImpl } from "../models";
import { llmClient } from "../llm/client";
import { planValidator } from "../validators";

export interface CompileResult {
  plan: Plan;
  attempts: number;
  errors: string[];
}

const MAX_RETRY_ATTEMPTS = 3;

export class PlanCompiler {
  async compile(userInput: string, taskId: string): Promise<CompileResult> {
    const errors: string[] = [];
    let attempts = 0;

    while (attempts < MAX_RETRY_ATTEMPTS) {
      attempts++;

      try {
        // Generate plan using LLM
        const plan = await llmClient.generatePlan(userInput, taskId);

        // Validate plan
        const validation = planValidator.validate(plan);

        if (validation.is_valid) {
          return { plan, attempts, errors: [] };
        }

        // Collect validation errors
        errors.push(...validation.errors);

        // If last attempt, return plan with errors
        if (attempts >= MAX_RETRY_ATTEMPTS) {
          return { plan, attempts, errors };
        }

        console.warn(`Plan validation failed (attempt ${attempts}):`, validation.errors);

      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(message);

        if (attempts >= MAX_RETRY_ATTEMPTS) {
          throw new Error(`Failed to compile plan after ${attempts} attempts: ${errors.join("; ")}`);
        }
      }
    }

    throw new Error("Failed to compile plan: Maximum retry attempts exceeded");
  }
}

export const planCompiler = new PlanCompiler();
```

---

## 4. Plan Validator (`lib/validators/plan-validator.ts`)

```typescript
import type { Plan, Step } from "../models";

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

  merge(other: ValidationResult): void {
    if (!other.is_valid) {
      this.is_valid = false;
      this.errors.push(...other.errors);
    }
  }
}

export class PlanValidator {
  private static readonly VALID_OPS = new Set([
    "SEARCH", "READ", "VERIFY", "SUMMARIZE", "OUTPUT", "HALT"
  ]);

  validate(plan: Plan): ValidationResult {
    const result = new ValidationResult(true);
    this._validateSchema(plan, result);
    this._validateActions(plan, result);
    this._validateOrdering(plan, result);
    this._validateDependencies(plan, result);
    this._validateControlFlow(plan, result);
    return result;
  }

  // Schema validation
  private _validateSchema(plan: Plan, result: ValidationResult): void {
    if (!plan.task_id) result.addError("Plan missing task_id");
    if (!plan.steps || !Array.isArray(plan.steps)) {
      result.addError("Plan missing or invalid steps array");
      return;
    }
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      if (!step.id) result.addError(`Step at index ${i} missing id`);
      if (!step.op) result.addError(`Step ${step.id || i} missing op`);
      if (!step.args || typeof step.args !== "object") {
        result.addError(`Step ${step.id || i} missing or invalid args`);
      }
    }
  }

  // Action validation
  private _validateActions(plan: Plan, result: ValidationResult): void {
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];

      if (!PlanValidator.VALID_OPS.has(step.op)) {
        result.addError(`Step ${step.id} has invalid op '${step.op}'`);
      }

      // Check required args
      switch (step.op) {
        case "SEARCH":
          if (!step.args.query) result.addError(`Step ${step.id} missing 'query'`);
          break;
        case "READ":
          if (!step.args.source_id) result.addError(`Step ${step.id} missing 'source_id'`);
          break;
        case "VERIFY":
          if (step.args.min_sources === undefined) {
            result.addError(`Step ${step.id} missing 'min_sources'`);
          }
          break;
        case "HALT":
          if (!step.args.reason) result.addError(`Step ${step.id} missing 'reason'`);
          break;
      }
    }
  }

  // Ordering validation
  private _validateOrdering(plan: Plan, result: ValidationResult): void {
    if (!plan.steps || plan.steps.length === 0) {
      result.addError("Plan has no steps");
      return;
    }

    const lastStep = plan.steps[plan.steps.length - 1];
    if (lastStep.op !== "OUTPUT" && lastStep.op !== "HALT") {
      result.addError(`Last step must be OUTPUT or HALT, but is '${lastStep.op}'`);
    }

    // VERIFY must come after READ
    const verifySteps = plan.steps.filter((s) => s.op === "VERIFY");
    for (const verifyStep of verifySteps) {
      const verifyIdx = plan.steps.indexOf(verifyStep);
      if (verifyIdx === 0) {
        result.addError(`Step ${verifyStep.id} (VERIFY) cannot be first step`);
        continue;
      }
      const hasReadBefore = plan.steps.slice(0, verifyIdx).some((s) => s.op === "READ");
      if (!hasReadBefore) {
        result.addError(`Step ${verifyStep.id} (VERIFY) must come after at least one READ`);
      }
    }

    // HALT must be last
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      if (step.op === "HALT" && i < plan.steps.length - 1) {
        result.addError(`Step ${step.id} (HALT) must be last step`);
      }
    }
  }

  // Dependency validation
  private _validateDependencies(plan: Plan, result: ValidationResult): void {
    const searchResults = new Set<string>();
    for (const step of plan.steps) {
      if (step.op === "SEARCH") searchResults.add(step.id);
    }

    for (const step of plan.steps) {
      if (step.op === "READ") {
        const sourceId = step.args.source_id;
        if (sourceId && !searchResults.has(sourceId)) {
          result.addError(
            `Step ${step.id} (READ) references source_id '${sourceId}' which is not a SEARCH step`
          );
        }
      }
    }
  }

  // Control flow validation
  private _validateControlFlow(plan: Plan, result: ValidationResult): void {
    const stepIds = new Set(plan.steps.map((s) => s.id));

    for (const step of plan.steps) {
      if (step.on_success && !stepIds.has(step.on_success)) {
        result.addError(`Step ${step.id} on_success references unknown step '${step.on_success}'`);
      }
      if (step.on_failure && !stepIds.has(step.on_failure)) {
        result.addError(`Step ${step.id} on_failure references unknown step '${step.on_failure}'`);
      }
      if (step.op === "OUTPUT" || step.op === "HALT") {
        if (step.on_success || step.on_failure) {
          result.addError(`Step ${step.id} (${step.op}) should not have successors`);
        }
      }
    }
  }
}

export const planValidator = new PlanValidator();
```

---

## 5. Data Models (`lib/models/plan.ts`)

```typescript
export type OperationType = "SEARCH" | "READ" | "VERIFY" | "SUMMARIZE" | "OUTPUT" | "HALT";

export interface Step {
  id: string;
  op: OperationType;
  args: Record<string, any>;
  on_success?: string | null;
  on_failure?: string | null;
}

export interface Plan {
  task_id: string;
  steps: Step[];
  created_at: Date;
  get_step(step_id: string): Step | null;
  get_first_step(): Step | null;
}

export class PlanImpl implements Plan {
  constructor(
    public task_id: string,
    public steps: Step[],
    public created_at: Date = new Date()
  ) {}

  get_step(step_id: string): Step | null {
    for (const step of this.steps) {
      if (step.id === step_id) return step;
    }
    return null;
  }

  get_first_step(): Step | null {
    return this.steps[0] ?? null;
  }

  toJSON(): Record<string, any> {
    return {
      task_id: this.task_id,
      steps: this.steps,
      created_at: this.created_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): PlanImpl {
    return new PlanImpl(
      data.task_id,
      data.steps.map((s: any) => ({
        id: s.id,
        op: s.op,
        args: s.args,
        on_success: s.on_success,
        on_failure: s.on_failure,
      })),
      new Date(data.created_at)
    );
  }
}
```

---

## 6. Integration (`lib/services/task-service.ts` - relevant portion)

```typescript
export class TaskService {
  async createTask(userInput: string, constraints?: Record<string, any>): Promise<Task> {
    const taskId = randomUUID();
    const task: Task = {
      task_id: taskId,
      user_input: userInput,
      constraints: constraints || {},
      created_at: new Date(),
    };

    // Save task
    taskRepository.createTask(task);

    // Create initial task state
    const taskState = new TaskStateImpl(taskId);
    taskRepository.upsertTaskState(taskState);

    // Emit TASK_CREATED event
    const event = new EventImpl(
      randomUUID(),
      taskId,
      "TASK_CREATED",
      { user_input: userInput, constraints }
    );
    eventRepository.createEvent(event);

    // === COMPILATION HAPPENS HERE ===
    const compileResult = await planCompiler.compile(userInput, taskId);
    taskRepository.savePlan(compileResult.plan);

    // Emit PLAN_COMPILED event
    const planEvent = new EventImpl(
      randomUUID(),
      taskId,
      "PLAN_COMPILED",
      { steps_count: compileResult.plan.steps.length, attempts: compileResult.attempts }
    );
    eventRepository.createEvent(planEvent);

    return task;
  }
}
```

---

## Flow Summary

```
POST /api/tasks
    ↓
TaskService.createTask(userInput)
    ↓
1. Create task & state
2. Emit TASK_CREATED
3. planCompiler.compile(userInput, taskId)
    ├─ LLM generates plan (Claude Sonnet 4.6)
    ├─ PlanValidator validates (pure code)
    └─ Retry up to 3 times
4. Save plan
5. Emit PLAN_COMPILED
    ↓
Return task
```
