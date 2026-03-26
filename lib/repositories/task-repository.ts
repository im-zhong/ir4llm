/**
 * Task repository for task persistence.
 */

import { and, desc, eq } from "drizzle-orm";
import { db } from "../db";
import { tasks, taskStates, plans } from "../db/schema";
import type { Task as TaskModel, TaskState as TaskStateModel, Plan as PlanModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { Task, TaskState, Plan, Step, ExecutionContext } from "../models";
import { TaskStateImpl, PlanImpl, StepStateImpl } from "../models";

/**
 * Convert database Task model to domain model.
 */
function taskToDomain(task: TaskModel): Task {
  return {
    task_id: task.task_id,
    user_input: task.user_input,
    constraints: task.constraints,
    plan_type: task.plan_type,
    created_at: new Date(task.created_at),
  };
}

/**
 * Convert database TaskState model to domain model.
 */
function taskStateToDomain(state: TaskStateModel): TaskState {
  return new TaskStateImpl(
    state.task_id,
    state.status,
    state.current_step,
    new Date(state.created_at),
    new Date(state.updated_at)
  );
}

/**
 * Convert domain Task to database model.
 */
function taskToDatabase(task: Task): TaskModel {
  return {
    task_id: task.task_id,
    user_input: task.user_input,
    constraints: task.constraints,
    plan_type: task.plan_type,
    created_at: task.created_at.toISOString(),
  };
}

/**
 * Convert domain TaskState to database model.
 */
function taskStateToDatabase(state: TaskState): TaskStateModel {
  return {
    task_id: state.task_id,
    status: state.status,
    current_step: state.current_step ?? null,
    created_at: state.created_at.toISOString(),
    updated_at: state.updated_at.toISOString(),
  };
}

/**
 * Convert domain Plan to database model.
 */
function planToDatabase(plan: Plan): PlanModel {
  return {
    task_id: plan.task_id,
    steps: plan.steps.map((step: Step) => ({
      id: step.id,
      op: step.op,
      args: step.args,
      on_success: step.on_success ?? null,
      on_failure: step.on_failure ?? null,
    })),
    created_at: plan.created_at.toISOString(),
  };
}

/**
 * Convert database Plan model to domain model.
 */
function planToDomain(plan: PlanModel): Plan {
  return new PlanImpl(
    plan.task_id,
    plan.steps.map((s: any) => ({
      id: s.id,
      op: s.op,
      args: s.args,
      on_success: s.on_success,
      on_failure: s.on_failure,
    })),
    new Date(plan.created_at)
  );
}

/**
 * Repository for task-related operations.
 */
export class TaskRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Create a new task.
   */
  createTask(task: Task): Task {
    const dbTask = taskToDatabase(task);
    this.db.insert(tasks).values(dbTask).run();
    return task;
  }

  /**
   * Get a task by ID.
   */
  getTask(taskId: string): Task | null {
    const result = this.db.select().from(tasks).where(eq(tasks.task_id, taskId)).get();
    return result ? taskToDomain(result) : null;
  }

  /**
   * List all tasks.
   */
  listTasks(): Task[] {
    const results = this.db.select().from(tasks).orderBy(desc(tasks.created_at)).all();
    return results.map(taskToDomain);
  }

  /**
   * Create or update a task state.
   */
  upsertTaskState(state: TaskState): TaskState {
    const dbState = taskStateToDatabase(state);
    this.db
      .insert(taskStates)
      .values(dbState)
      .onConflictDoUpdate({
        target: taskStates.task_id,
        set: {
          status: dbState.status,
          current_step: dbState.current_step,
          updated_at: dbState.updated_at,
        },
      })
      .run();
    return state;
  }

  /**
   * Get a task state by ID.
   */
  getTaskState(taskId: string): TaskState | null {
    const result = this.db.select().from(taskStates).where(eq(taskStates.task_id, taskId)).get();
    return result ? taskStateToDomain(result) : null;
  }

  /**
   * Save a plan.
   */
  savePlan(plan: Plan): Plan {
    const dbPlan = planToDatabase(plan);
    this.db
      .insert(plans)
      .values(dbPlan)
      .onConflictDoUpdate({
        target: plans.task_id,
        set: {
          steps: dbPlan.steps,
        },
      })
      .run();
    return plan;
  }

  /**
   * Get a plan by task ID.
   */
  getPlan(taskId: string): Plan | null {
    const result = this.db.select().from(plans).where(eq(plans.task_id, taskId)).get();
    return result ? planToDomain(result) : null;
  }
}

// Export singleton instance
export const taskRepository = new TaskRepository(db);
