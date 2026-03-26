/**
 * Action dispatcher for runtime operations.
 */

import type { Step } from "../models";
import type { ExecutionContext } from "../models";
import {
  opSearch,
  opRead,
  opVerify,
  opSummarize,
  opOutput,
  opHalt,
  opChat,
  opTool,
  opSkill,
  opCall,
} from "../operations";

/**
 * Raised when an invalid action is dispatched.
 */
export class InvalidActionError extends Error {
  constructor(op: string) {
    super(`Invalid action: ${op}`);
    this.name = "InvalidActionError";
  }
}

/**
 * Operation handler type.
 */
type OperationHandler = (
  context: ExecutionContext,
  args: Record<string, any>
) => Promise<any>;

/**
 * Dispatches steps to appropriate operation handlers.
 */
export class Dispatcher {
  private static readonly OPS: Record<string, OperationHandler> = {
    SEARCH: opSearch,
    READ: opRead,
    VERIFY: opVerify,
    SUMMARIZE: opSummarize,
    OUTPUT: opOutput,
    HALT: opHalt,
    CHAT: opChat,
    TOOL: opTool,
    SKILL: opSkill,
    CALL: opCall,
  };

  /**
   * Dispatch a step to appropriate handler.
   */
  async dispatch(step: Step, context: ExecutionContext): Promise<any> {
    const handler = Dispatcher.OPS[step.op];

    if (!handler) {
      throw new InvalidActionError(step.op);
    }

    return await handler(context, step.args);
  }
}

// Export singleton instance
export const dispatcher = new Dispatcher();
