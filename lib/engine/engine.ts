/**
 * Core execution engine for deterministic task execution.
 */

import { randomUUID } from "crypto";

import type { Plan, Step } from "../models";
import type { TaskState, StepState, ExecutionContext, Event } from "../models";
import { TaskStateImpl, StepStateImpl, EventImpl } from "../models";
import { dispatcher, InvalidActionError } from "./dispatcher";
import { checkpointManager } from "./checkpoint-manager";
import { recoveryManager, FatalError, RecoverableError } from "./recovery-manager";
import { runtimeValidator } from "../validators";

/**
 * Event callback type.
 */
type EventCallback = (event: Event) => void;

/**
 * Core execution engine with validation, checkpointing, and recovery.
 */
export class Engine {
  private eventCallback: EventCallback;
  private events: Event[] = [];

  constructor(eventCallback?: EventCallback) {
    this.eventCallback = eventCallback || this.defaultEventCallback.bind(this);
  }

  /**
   * Execute a task through the plan.
   */
  async runTask(
    taskId: string,
    plan: Plan,
    taskState: TaskState,
    context: ExecutionContext,
    stepStates: Record<string, StepState>
  ): Promise<{
    taskState: TaskState;
    context: ExecutionContext;
    stepStates: Record<string, StepState>;
    events: Event[];
  }> {
    taskState.status = "running";
    this.events = [];

    try {
      const firstStep = plan.get_first_step();
      if (!firstStep) {
        throw new Error("Plan has no steps");
      }

      let currentStepId: string | null = taskState.current_step || firstStep.id;

      while (true) {
        const step = plan.get_step(currentStepId);

        if (!step) {
          // No more steps to execute
          taskState.status = "completed";
          this.emitEvent(
            "TASK_COMPLETED",
            taskId,
            null,
            { status: "completed", message: "All steps completed" }
          );
          break;
        }

        // Get or initialize step state
        let stepState = stepStates[step.id];
        if (!stepState) {
          stepState = new StepStateImpl(step.id);
          stepStates[step.id] = stepState;
        }

        // Execute step
        currentStepId = await this.executeStep(
          taskId,
          plan,
          step,
          taskState,
          context,
          stepStates,
          stepState
        );

        // Check if task should pause or complete
        if (currentStepId === "__COMPLETED__") {
          // Task completed normally (OUTPUT or HALT executed)
          taskState.status = "completed";
          taskState.current_step = undefined;
          this.emitEvent(
            "TASK_COMPLETED",
            taskId,
            null,
            { status: "completed", message: "Execution completed successfully" }
          );
          break;
        }

        if (currentStepId === null) {
          // Task was paused (e.g., recoverable error)
          taskState.status = "paused";
          this.emitEvent(
            "TASK_PAUSED",
            taskId,
            null,
            { reason: "Paused by system" }
          );
          break;
        }

        taskState.updated_at = new Date();
      }

    } catch (error) {
      if (error instanceof FatalError) {
        taskState.status = "failed";
        this.emitEvent(
          "STEP_FAILED",
          taskId,
          error.step.id,
          { error: error.message, fatal: true }
        );
      } else {
        taskState.status = "failed";
        this.emitEvent(
          "STEP_FAILED",
          taskId,
          taskState.current_step ?? null,
          { error: error instanceof Error ? error.message : String(error), unexpected: true }
        );
      }
    }

    return {
      taskState,
      context,
      stepStates,
      events: this.events,
    };
  }

  /**
   * Execute a single step with validation and checkpointing.
   */
  private async executeStep(
    taskId: string,
    plan: Plan,
    step: Step,
    taskState: TaskState,
    context: ExecutionContext,
    stepStates: Record<string, StepState>,
    stepState: StepState
  ): Promise<string | null> {
    // Update step state
    stepState.status = "running";
    stepState.started_at = new Date();

    // Emit step started event
    this.emitEvent("STEP_STARTED", taskId, step.id, { op: step.op, args: step.args });

    // Save checkpoint before execution
    await checkpointManager.createCheckpoint(
      taskId,
      step.id,
      context,
      stepStates
    );
    this.emitEvent("CHECKPOINT_CREATED", taskId, step.id, {});

    try {
      // Pre-execution validation
      const preValidation = runtimeValidator.validatePreconditions(step, context);
      if (!preValidation.is_valid) {
        throw new RecoverableError(
          `Precondition validation failed: ${preValidation.errors.join(", ")}`,
          step
        );
      }

      // Execute the step
      const result = await dispatcher.dispatch(step, context);

      // Post-execution validation
      const postValidation = runtimeValidator.validateResult(step, result, context);
      if (!postValidation.is_valid) {
        throw new RecoverableError(
          `Result validation failed: ${postValidation.errors.join(", ")}`,
          step
        );
      }

      // Apply result to context
      this.applyResult(context, step, result);

      // Mark step as success
      stepState.status = "success";
      stepState.ended_at = new Date();
      stepState.output_data = { result };

      // Emit step completed event
      this.emitEvent(
        "STEP_COMPLETED",
        taskId,
        step.id,
        { result: String(result).substring(0, 200) }
      );

      // For OUTPUT or HALT operations, return special value to complete task
      if (step.op === "OUTPUT" || step.op === "HALT") {
        return "__COMPLETED__";
      }

      // Determine next step
      const nextStep = this.resolveNextStep(step, result, context);
      taskState.current_step = nextStep ?? undefined;

      return nextStep;

    } catch (error) {
      // For OUTPUT or HALT operations, always complete the task even on error
      if (step.op === "OUTPUT" || step.op === "HALT") {
        stepState.status = "success";
        stepState.ended_at = new Date();
        stepState.error = error instanceof Error ? error.message : String(error);
        stepState.output_data = {
          result: `Error: ${error instanceof Error ? error.message : String(error)}`,
        };
        this.emitEvent(
          "STEP_COMPLETED",
          taskId,
          step.id,
          { result: `Error: ${error instanceof Error ? error.message : String(error)}`.substring(0, 200) }
        );
        return "__COMPLETED__";
      }

      if (error instanceof RecoverableError) {
        // Handle recoverable error
        const nextStep = await recoveryManager.handleRetryOrPause(
          step,
          error,
          stepState,
          checkpointManager
        );

        if (nextStep === null) {
          stepState.status = "failed";
          stepState.ended_at = new Date();
          return null;
        }

        return nextStep;
      } else if (error instanceof FatalError) {
        // Fatal error - propagate up
        stepState.status = "failed";
        stepState.ended_at = new Date();
        throw error;
      } else if (error instanceof InvalidActionError) {
        // Invalid action - fatal error
        stepState.status = "failed";
        stepState.ended_at = new Date();
        throw new FatalError(error.message, step);
      } else {
        // Unknown error - treat as fatal
        stepState.status = "failed";
        stepState.ended_at = new Date();
        throw new FatalError(
          error instanceof Error ? error.message : String(error),
          step
        );
      }
    }
  }

  /**
   * Apply operation result to context.
   */
  private applyResult(
    context: ExecutionContext,
    step: Step,
    result: any
  ): ExecutionContext {
    switch (step.op) {
      case "SEARCH":
        context.variables[`search_${step.id}`] = result;
        context.artifacts[`search_${step.id}`] = JSON.stringify(result).substring(0, 500);
        break;

      case "READ":
        context.variables[`read_${step.id}`] = result;
        context.artifacts[`read_${step.id}`] = (result.content || "").substring(0, 500);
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
        context.variables[`chat_${step.id}`] = result;
        context.artifacts[`chat_${step.id}`] = (result as string).substring(0, 500);
        break;

      case "TOOL":
        context.variables[`tool_${step.id}`] = result;
        context.artifacts[`tool_${step.id}`] = JSON.stringify(result).substring(0, 500);
        break;

      case "CALL":
        // Store CALL result with custom variable name if provided
        const callResultVar = result.result_variable || step.args.result_variable || `call_${step.id}`;
        context.variables[callResultVar] = result;
        context.artifacts[callResultVar] = JSON.stringify(result).substring(0, 500);
        // Store events if available
        if (result.events && Array.isArray(result.events)) {
          context.messages.push(
            `[CALL ${step.id}] Sub-task ${result.sub_task_id} completed in ${result.execution_time}ms`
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

      case "OUTPUT":
        // Output doesn't need to store anything
        break;

      case "HALT":
        context.variables.halt_reason = result.reason;
        context.artifacts.halt_reason = result.reason;
        break;
    }

    return context;
  }

  /**
   * Determine next step based on step outcome.
   */
  private resolveNextStep(
    step: Step,
    _result: any,
    _context: ExecutionContext
  ): string | null {
    if (step.op === "OUTPUT" || step.op === "HALT") {
      return null;
    }

    return step.on_success ?? null;
  }

  /**
   * Emit an execution event.
   */
  private emitEvent(
    eventType: Event["type"],
    taskId: string,
    stepId: string | null,
    payload: Record<string, any>
  ): void {
    const event = new EventImpl(
      randomUUID(),
      taskId,
      eventType,
      payload,
      stepId
    );

    this.events.push(event);
    this.eventCallback(event);
  }

  /**
   * Default event callback (logs events).
   */
  private defaultEventCallback(event: Event): void {
    console.info(
      "Event emitted:",
      event.event_id,
      event.task_id,
      event.step_id,
      event.type
    );
  }
}

// Export singleton instance
export const engine = new Engine();
