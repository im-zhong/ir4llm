/**
 * Plan repository for plan persistence.
 */

import { eq } from "drizzle-orm";
import { db } from "../db";
import { plans } from "../db/schema";
import type { Plan as PlanModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { Plan } from "../models";

/**
 * Convert domain Plan to database model.
 */
function planToDatabase(plan: Plan): PlanModel {
  return {
    task_id: plan.task_id,
    steps: plan.steps.map((step: any) => ({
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
  return {
    task_id: plan.task_id,
    steps: plan.steps.map((s: any) => ({
      id: s.id,
      op: s.op,
      args: s.args,
      on_success: s.on_success,
      on_failure: s.on_failure,
    })),
    created_at: new Date(plan.created_at),
    get_step(step_id: string): any {
      for (const step of plan.steps) {
        if (step.id === step_id) {
          return step;
        }
      }
      return null;
    },
    get_first_step(): any {
      return plan.steps[0] ?? null;
    },
  };
}

/**
 * Repository for plan-related operations.
 */
export class PlanRepository {
  constructor(private readonly db: DrizzleDB) {}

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

  /**
   * Delete a plan.
   */
  deletePlan(taskId: string): boolean {
    const result = this.db.delete(plans).where(eq(plans.task_id, taskId)).run();
    return result.changes > 0;
  }
}

// Export singleton instance
export const planRepository = new PlanRepository(db);
