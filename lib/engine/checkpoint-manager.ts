/**
 * Checkpoint manager for execution resumability.
 */

import { randomUUID } from "crypto";

import type { ExecutionContext } from "../models";
import type { StepState } from "../models";
import { CheckpointImpl } from "../models";
import { checkpointRepository } from "../repositories";

/**
 * Checkpoint manager for creating and managing execution checkpoints.
 */
export class CheckpointManager {
  /**
   * Create a checkpoint before executing a step.
   */
  async createCheckpoint(
    taskId: string,
    stepId: string,
    contextSnapshot: ExecutionContext,
    stepStates: Record<string, StepState>
  ): Promise<void> {
    const checkpoint = new CheckpointImpl(
      randomUUID(),
      taskId,
      stepId,
      {
        variables: contextSnapshot.variables,
        artifacts: contextSnapshot.artifacts,
        messages: contextSnapshot.messages,
      },
      Object.fromEntries(
        Object.entries(stepStates).map(([key, state]) => [key, state])
      )
    );

    checkpointRepository.createCheckpoint(checkpoint);
  }

  /**
   * Get the most recent checkpoint for a task.
   */
  async getLatestCheckpoint(taskId: string) {
    const checkpoints = checkpointRepository.listCheckpoints(taskId);
    return checkpoints[0] ?? null;
  }

  /**
   * Get a specific checkpoint by ID.
   */
  async getCheckpoint(checkpointId: string) {
    return checkpointRepository.getCheckpoint(checkpointId);
  }

  /**
   * Delete old checkpoints for a task (keep only the latest N).
   */
  async pruneOldCheckpoints(taskId: string, keepCount: number = 5): Promise<void> {
    const checkpoints = checkpointRepository.listCheckpoints(taskId);

    for (let i = keepCount; i < checkpoints.length; i++) {
      checkpointRepository.deleteCheckpoint(checkpoints[i].checkpoint_id);
    }
  }
}

// Export singleton instance
export const checkpointManager = new CheckpointManager();
