/**
 * Task service for high-level task lifecycle management.
 */

import { randomUUID } from "crypto";

import type { Task, Plan, TaskState, ExecutionContext, StepState, Event } from "../models";
import { TaskStateImpl, StepStateImpl, EventImpl } from "../models";
import { taskRepository } from "../repositories";
import { contextRepository } from "../repositories";
import { eventRepository } from "../repositories";
import { checkpointRepository } from "../repositories";
import { planCompiler } from "../planner";
import { Engine, engine } from "../engine";

/**
 * Task service for managing task lifecycle.
 */
export class TaskService {
  /**
   * Create a new task with plan compilation.
   */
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

    // Emit task created event
    const event = new EventImpl(
      randomUUID(),
      taskId,
      "TASK_CREATED",
      { user_input: userInput, constraints }
    );
    eventRepository.createEvent(event);

    // Compile plan
    const compileResult = await planCompiler.compile(userInput, taskId);
    taskRepository.savePlan(compileResult.plan);

    // Emit plan compiled event
    const planEvent = new EventImpl(
      randomUUID(),
      taskId,
      "PLAN_COMPILED",
      { steps_count: compileResult.plan.steps.length, attempts: compileResult.attempts }
    );
    eventRepository.createEvent(planEvent);

    return task;
  }

  /**
   * Execute a task.
   */
  async runTask(taskId: string): Promise<{
    taskState: TaskState;
    context: ExecutionContext;
    stepStates: Record<string, StepState>;
    events: Event[];
  }> {
    // Get task and plan
    const task = taskRepository.getTask(taskId);
    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    const plan = taskRepository.getPlan(taskId);
    if (!plan) {
      throw new Error(`Plan not found for task: ${taskId}`);
    }

    // Get or create task state
    let taskState = taskRepository.getTaskState(taskId);
    if (!taskState) {
      taskState = new TaskStateImpl(taskId);
    }

    // Get or create execution context
    let context = contextRepository.getContext(taskId);
    if (!context) {
      context = {
        variables: {},
        artifacts: {},
        messages: [],
      };
    }

    // Get step states from checkpoints if resuming
    const stepStates: Record<string, StepState> = {};
    const checkpoints = checkpointRepository.listCheckpoints(taskId);
    if (checkpoints.length > 0) {
      const latest = checkpoints[0];
      for (const [stepId, state] of Object.entries(latest.step_states)) {
        stepStates[stepId] = StepStateImpl.fromJSON(state as any);
      }
    }

    // Create event callback to persist events
    const eventCallback = (event: Event) => {
      eventRepository.createEvent(event);
    };

    // Create engine instance with event callback
    const taskEngine = new Engine(eventCallback);

    // Execute task
    const result = await taskEngine.runTask(
      taskId,
      plan,
      taskState,
      context,
      stepStates
    );

    // Save results
    taskRepository.upsertTaskState(result.taskState);
    contextRepository.saveContext(taskId, result.context);

    return result;
  }

  /**
   * Pause a running task.
   */
  async pauseTask(taskId: string): Promise<TaskState> {
    const taskState = taskRepository.getTaskState(taskId);
    if (!taskState) {
      throw new Error(`Task state not found: ${taskId}`);
    }

    if (taskState.status !== "running") {
      throw new Error(`Cannot pause task with status: ${taskState.status}`);
    }

    taskState.status = "paused";
    taskState.updated_at = new Date();
    taskRepository.upsertTaskState(taskState);

    // Emit pause event
    const event = new EventImpl(randomUUID(), taskId, "TASK_PAUSED", {});
    eventRepository.createEvent(event);

    return taskState;
  }

  /**
   * Resume a paused task from checkpoint.
   */
  async resumeTask(
    taskId: string,
    checkpointId?: string
  ): Promise<TaskState> {
    const taskState = taskRepository.getTaskState(taskId);
    if (!taskState) {
      throw new Error(`Task state not found: ${taskId}`);
    }

    if (taskState.status !== "paused") {
      throw new Error(`Cannot resume task with status: ${taskState.status}`);
    }

    // If checkpoint specified, restore from it
    if (checkpointId) {
      const checkpoint = checkpointRepository.getCheckpoint(checkpointId);
      if (!checkpoint) {
        throw new Error(`Checkpoint not found: ${checkpointId}`);
      }

      // Restore context
      const context: ExecutionContext = {
        variables: checkpoint.context_snapshot.variables,
        artifacts: checkpoint.context_snapshot.artifacts,
        messages: checkpoint.context_snapshot.messages,
      };
      contextRepository.saveContext(taskId, context);

      // Set current step
      taskState.current_step = checkpoint.step_id;
    }

    taskState.status = "running";
    taskState.updated_at = new Date();
    taskRepository.upsertTaskState(taskState);

    // Emit resume event
    const event = new EventImpl(
      randomUUID(),
      taskId,
      "TASK_RESUMED",
      { checkpoint_id: checkpointId }
    );
    eventRepository.createEvent(event);

    return taskState;
  }

  /**
   * Get detailed task inspection.
   */
  async inspectTask(taskId: string): Promise<{
    task: Task | null;
    taskState: TaskState | null;
    plan: Plan | null;
    stepStates: Record<string, StepState>;
    events: Event[];
    checkpoints: any[];
  }> {
    const task = taskRepository.getTask(taskId);
    const taskState = taskRepository.getTaskState(taskId);
    const plan = taskRepository.getPlan(taskId);
    const events = eventRepository.getEvents(taskId);
    const checkpoints = checkpointRepository.listCheckpoints(taskId);

    // Get step states from latest checkpoint
    const stepStates: Record<string, StepState> = {};
    if (checkpoints.length > 0) {
      const latest = checkpoints[0];
      for (const [stepId, state] of Object.entries(latest.step_states)) {
        stepStates[stepId] = StepStateImpl.fromJSON(state as any);
      }
    }

    return {
      task,
      taskState,
      plan,
      stepStates,
      events,
      checkpoints,
    };
  }
}

// Export singleton instance
export const taskService = new TaskService();
