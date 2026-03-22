/**
 * Context repository for execution context persistence.
 */

import { eq } from "drizzle-orm";
import { db } from "../db";
import { contexts } from "../db/schema";
import type { Context as ContextModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { ExecutionContext } from "../models";

/**
 * Convert database Context model to domain model.
 */
function contextToDomain(context: ContextModel): ExecutionContext {
  return {
    variables: context.variables,
    artifacts: context.artifacts,
    messages: context.messages,
  };
}

/**
 * Convert domain ExecutionContext to database model.
 */
function contextToDatabase(context: ExecutionContext, taskId: string): ContextModel {
  return {
    task_id: taskId,
    variables: context.variables,
    artifacts: context.artifacts,
    messages: context.messages,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Repository for context-related operations.
 */
export class ContextRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Save execution context.
   */
  saveContext(taskId: string, context: ExecutionContext): ExecutionContext {
    const dbContext = contextToDatabase(context, taskId);
    this.db
      .insert(contexts)
      .values(dbContext)
      .onConflictDoUpdate({
        target: contexts.task_id,
        set: {
          variables: dbContext.variables,
          artifacts: dbContext.artifacts,
          messages: dbContext.messages,
          updated_at: dbContext.updated_at,
        },
      })
      .run();
    return context;
  }

  /**
   * Get execution context by task ID.
   */
  getContext(taskId: string): ExecutionContext | null {
    const result = this.db.select().from(contexts).where(eq(contexts.task_id, taskId)).get();
    return result ? contextToDomain(result) : null;
  }

  /**
   * Delete execution context.
   */
  deleteContext(taskId: string): boolean {
    const result = this.db.delete(contexts).where(eq(contexts.task_id, taskId)).run();
    return result.changes > 0;
  }
}

// Export singleton instance
export const contextRepository = new ContextRepository(db);
