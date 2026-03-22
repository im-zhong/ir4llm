/**
 * Recovery manager for error handling and retry logic.
 */

import type { Step } from "../models";
import type { StepState } from "../models";
import { checkpointManager } from "./checkpoint-manager";

/**
 * Maximum retry attempts for recoverable errors.
 */
const MAX_RETRY_ATTEMPTS = 3;

/**
 * Fatal error - cannot be recovered.
 */
export class FatalError extends Error {
  constructor(message: string, public step: Step) {
    super(message);
    this.name = "FatalError";
  }
}

/**
 * Recoverable error - can be retried.
 */
export class RecoverableError extends Error {
  constructor(message: string, public step: Step) {
    super(message);
    this.name = "RecoverableError";
  }
}

/**
 * Recovery manager for handling errors and deciding retry/pause strategy.
 */
export class RecoveryManager {
  /**
   * Handle retry or pause based on error and step state.
   */
  async handleRetryOrPause(
    step: Step,
    error: RecoverableError,
    stepState: StepState,
    _checkpointManager: typeof checkpointManager
  ): Promise<string | null> {
    stepState.attempt++;

    if (stepState.attempt >= MAX_RETRY_ATTEMPTS) {
      // Max retries exceeded, pause execution
      return null;
    }

    // Determine next step based on error type
    // For now, we'll retry the same step
    // In production, this could be more sophisticated
    if (step.on_failure) {
      return step.on_failure;
    }

    // If no on_failure, pause
    return null;
  }

  /**
   * Determine if an error is fatal or recoverable.
   */
  classifyError(error: unknown, step: Step): Error {
    if (error instanceof FatalError) {
      return error;
    }

    if (error instanceof RecoverableError) {
      return error;
    }

    // Default to recoverable for unknown errors
    return new RecoverableError(
      error instanceof Error ? error.message : String(error),
      step
    );
  }
}

// Export singleton instance
export const recoveryManager = new RecoveryManager();
