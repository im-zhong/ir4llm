/**
 * Context Manager for handling context isolation and merging during CALL operations.
 */

import type { ExecutionContext } from "../models";

/**
 * Maximum recursion depth to prevent infinite CALL loops.
 */
const MAX_CALL_DEPTH = 10;

/**
 * Context Manager for handling parent/child context isolation.
 */
export class ContextManager {
  /**
   * Create a deep copy of the execution context.
   */
  static deepCopy(context: ExecutionContext): ExecutionContext {
    return {
      variables: JSON.parse(JSON.stringify(context.variables)),
      artifacts: JSON.parse(JSON.stringify(context.artifacts)),
      messages: [...context.messages],
    };
  }

  /**
   * Save parent context before CALL operation.
   */
  static saveParentContext(context: ExecutionContext): ExecutionContext {
    return this.deepCopy(context);
  }

  /**
   * Create clean child context with parameters.
   */
  static createChildContext(
    parameters: Record<string, any>
  ): ExecutionContext {
    return {
      variables: { ...parameters },
      artifacts: {},
      messages: [],
    };
  }

  /**
   * Merge child result into parent context.
   */
  static mergeChildResult(
    parentContext: ExecutionContext,
    childContext: ExecutionContext,
    resultVariable: string,
    childResult: any
  ): ExecutionContext {
    // Merge result into parent variables
    parentContext.variables[resultVariable] = childResult;

    // Optionally merge child artifacts (truncated)
    for (const [key, value] of Object.entries(childContext.artifacts)) {
      const artifactKey = `call_${resultVariable}_${key}`;
      parentContext.artifacts[artifactKey] = String(value).substring(0, 500);
    }

    // Optionally merge child messages (prefixed)
    for (const message of childContext.messages) {
      parentContext.messages.push(`[SUBTASK] ${message}`);
    }

    return parentContext;
  }

  /**
   * Check call depth and increment.
   */
  static incrementCallDepth(context: ExecutionContext): number {
    const currentDepth = context.variables.call_depth || 0;

    if (currentDepth >= MAX_CALL_DEPTH) {
      throw new Error(
        `Maximum call depth (${MAX_CALL_DEPTH}) exceeded. Possible infinite recursion.`
      );
    }

    context.variables.call_depth = currentDepth + 1;
    return context.variables.call_depth;
  }

  /**
   * Decrement call depth after CALL returns.
   */
  static decrementCallDepth(context: ExecutionContext): number {
    const currentDepth = context.variables.call_depth || 0;

    if (currentDepth > 0) {
      context.variables.call_depth = currentDepth - 1;
    }

    return context.variables.call_depth;
  }

  /**
   * Get current call depth.
   */
  static getCallDepth(context: ExecutionContext): number {
    return context.variables.call_depth || 0;
  }

  /**
   * Restore context from snapshot.
   */
  static restoreContext(
    originalContext: ExecutionContext,
    snapshot: ExecutionContext
  ): ExecutionContext {
    originalContext.variables = snapshot.variables;
    originalContext.artifacts = snapshot.artifacts;
    originalContext.messages = snapshot.messages;
    return originalContext;
  }

  /**
   * Get result variable name for CALL operation.
   */
  static getResultVariable(stepId: string, args: Record<string, any>): string {
    return args.result_variable || `call_${stepId}`;
  }

  /**
   * Validate CALL arguments.
   */
  static validateCallArgs(args: Record<string, any>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!args.sub_task_description || typeof args.sub_task_description !== "string") {
      errors.push("CALL operation requires 'sub_task_description' argument (string)");
    }

    if (!args.parameters || typeof args.parameters !== "object" || Array.isArray(args.parameters)) {
      errors.push("CALL operation requires 'parameters' argument (object)");
    }

    if (args.timeout !== undefined && (typeof args.timeout !== "number" || args.timeout <= 0)) {
      errors.push("CALL operation 'timeout' must be a positive number");
    }

    if (args.on_failure_action && !["error", "fallback", "continue"].includes(args.on_failure_action)) {
      errors.push(
        "CALL operation 'on_failure_action' must be one of: 'error', 'fallback', 'continue'"
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
