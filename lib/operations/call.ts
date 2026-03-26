/**
 * CALL operation implementation for function-like sub-task execution.
 */

import type { ExecutionContext } from "../models";
import { ContextManager } from "../managers";
import { taskService } from "../services";
import { randomUUID } from "crypto";
import { skillRegistry } from "../skills/skill-registry";
import { opSkill } from "./skill";

/**
 * Result from CALL operation.
 */
export interface CallResult {
  success: boolean;
  sub_task_id?: string;
  result?: any;
  error?: string;
  execution_time: number;
  events: any[];
  result_variable?: string;
  child_artifacts?: Record<string, any>;
  child_messages?: string[];
  // Skill-specific fields
  skill_name?: string;
  skill_auto_generated?: boolean;
}

/**
 * Execute CALL operation.
 */
export async function opCall(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<CallResult> {
  const startTime = Date.now();

  // Validate arguments
  const validation = ContextManager.validateCallArgs(args);
  if (!validation.isValid) {
    throw new Error(`CALL validation failed: ${validation.errors.join(", ")}`);
  }

  const {
    sub_task_description,
    skill_name,
    parameters,
    timeout = 300000, // Default 5 minutes
    constraints = {},
    result_variable,
    on_failure_action = "error",
    fallback_value,
    use_skill_if_available = true,
  } = args;

  // Check if a skill with this name exists (if skill_name is provided)
  if (skill_name && use_skill_if_available) {
    const skill = await skillRegistry.get(skill_name);
    if (skill) {
      // Execute skill instead of creating sub-task
      try {
        const skillResult = await opSkill(context, {
          name: skill_name,
          parameters,
          description: sub_task_description,
          auto_generate: false, // Skill already exists
        });

        const executionTime = Date.now() - startTime;

        return {
          success: skillResult.success,
          result: skillResult.result,
          error: skillResult.error,
          execution_time: executionTime,
          events: [],
          result_variable,
          skill_name: skillResult.skillName,
          skill_auto_generated: false,
        };
      } catch (skillError) {
        // If skill execution fails, fall back to sub-task creation
        console.warn(`Skill '${skill_name}' execution failed, falling back to sub-task: ${skillError}`);
      }
    }
  }

  // Check recursion depth
  const callDepth = ContextManager.incrementCallDepth(context);

  try {
    // Save parent context
    const parentContextSnapshot = ContextManager.saveParentContext(context);

    // Create child task
    const subTask = await taskService.createTask(sub_task_description, {
      ...constraints,
      plan_type: constraints.plan_type || "linear",
    });

    const subTaskId = subTask.task_id;

    // Execute child task with timeout
    const executionPromise = taskService.runTask(subTaskId);

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Sub-task timeout after ${timeout}ms`)), timeout)
    );

    let subTaskResult: any;

    try {
      const raceResult = await Promise.race([executionPromise, timeoutPromise]);
      subTaskResult = raceResult;
    } catch (timeoutError: unknown) {
      // Handle timeout
      if (on_failure_action === "error") {
        throw new Error(`CALL sub-task timeout: ${timeoutError instanceof Error ? timeoutError.message : String(timeoutError)}`);
      } else if (on_failure_action === "fallback") {
        subTaskResult = {
          taskState: { status: "failed" },
          context: { variables: { fallback: fallback_value } },
        };
      } else {
        // continue
        subTaskResult = {
          taskState: { status: "failed" },
          context: { variables: {} },
        };
      }
    }

    // Extract result from child context
    let childResult: any = null;
    let success = true;
    let errorMessage: string | undefined;

    if (subTaskResult.taskState.status === "completed") {
      // Try to get result from OUTPUT operation's data
      childResult = subTaskResult.context.variables.output ||
                   subTaskResult.context.variables.summary ||
                   subTaskResult.context;
    } else if (subTaskResult.taskState.status === "failed") {
      success = false;
      errorMessage = `Sub-task failed with status: ${subTaskResult.taskState.status}`;

      if (on_failure_action === "error") {
        throw new Error(errorMessage);
      } else if (on_failure_action === "fallback") {
        childResult = fallback_value;
      }
      // If on_failure_action === "continue", we'll continue with success=false
    }

    const executionTime = Date.now() - startTime;

    // Get events from sub-task
    const events: any[] = [];
    if (subTaskResult.events) {
      for (const event of subTaskResult.events) {
        events.push({
          ...event,
          sub_task_id: subTaskId,
        });
      }
    }

    return {
      success,
      sub_task_id: subTaskId,
      result: childResult,
      error: errorMessage,
      execution_time: executionTime,
      events,
      // Include result variable name for engine to use
      result_variable: result_variable,
      // Include child artifacts for optional merging
      child_artifacts: subTaskResult.context.artifacts,
      child_messages: subTaskResult.context.messages,
    };

  } finally {
    // Decrement call depth
    ContextManager.decrementCallDepth(context);
  }
}
