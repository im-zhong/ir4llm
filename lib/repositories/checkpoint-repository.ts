/**
 * Checkpoint repository for checkpoint persistence.
 */

import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { checkpoints } from "../db/schema";
import type { Checkpoint as CheckpointModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { Checkpoint } from "../models";

/**
 * Convert database Checkpoint model to domain model.
 */
function checkpointToDomain(checkpoint: CheckpointModel): Checkpoint {
  return {
    checkpoint_id: checkpoint.checkpoint_id,
    task_id: checkpoint.task_id,
    step_id: checkpoint.step_id,
    context_snapshot: checkpoint.context_snapshot,
    step_states: checkpoint.step_states,
    created_at: new Date(checkpoint.created_at),
  };
}

/**
 * Convert domain Checkpoint to database model.
 */
function checkpointToDatabase(checkpoint: Checkpoint): CheckpointModel {
  return {
    checkpoint_id: checkpoint.checkpoint_id,
    task_id: checkpoint.task_id,
    step_id: checkpoint.step_id,
    context_snapshot: checkpoint.context_snapshot,
    step_states: checkpoint.step_states,
    created_at: checkpoint.created_at.toISOString(),
  };
}

/**
 * Repository for checkpoint-related operations.
 */
export class CheckpointRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Create a new checkpoint.
   */
  createCheckpoint(checkpoint: Checkpoint): Checkpoint {
    const dbCheckpoint = checkpointToDatabase(checkpoint);
    this.db.insert(checkpoints).values(dbCheckpoint).run();
    return checkpoint;
  }

  /**
   * Get a checkpoint by ID.
   */
  getCheckpoint(checkpointId: string): Checkpoint | null {
    const result = this.db.select().from(checkpoints).where(eq(checkpoints.checkpoint_id, checkpointId)).get();
    return result ? checkpointToDomain(result) : null;
  }

  /**
   * List checkpoints for a task.
   */
  listCheckpoints(taskId: string): Checkpoint[] {
    const results = this.db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.task_id, taskId))
      .orderBy(desc(checkpoints.created_at))
      .all();
    return results.map(checkpointToDomain);
  }

  /**
   * Delete a checkpoint.
   */
  deleteCheckpoint(checkpointId: string): boolean {
    const result = this.db.delete(checkpoints).where(eq(checkpoints.checkpoint_id, checkpointId)).run();
    return result.changes > 0;
  }
}

// Export singleton instance
export const checkpointRepository = new CheckpointRepository(db);
