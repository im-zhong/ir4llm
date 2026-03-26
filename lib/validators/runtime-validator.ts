/**
 * Runtime validation for execution state and results.
 */

import type { Step } from "../models";
import type { ExecutionContext } from "../models";
import { ValidationResult } from "./plan-validator";

/**
 * Validates runtime state and operation results.
 */
export class RuntimeValidator {
  /**
   * Validate preconditions before executing a step.
   */
  validatePreconditions(step: Step, context: ExecutionContext): ValidationResult {
    const result = new ValidationResult(true);

    switch (step.op) {
      case "READ":
        // Ensure source exists in context
        const sourceId = step.args.source_id;
        const searchKey = `search_${sourceId}`;
        if (!(searchKey in context.variables)) {
          result.addError(
            `Source '${sourceId}' not found in search results`
          );
        }
        break;

      case "SUMMARIZE":
        // Ensure there are read documents
        const hasRead = Object.keys(context.variables).some((k) => k.startsWith("read_"));
        if (!hasRead) {
          result.addError(
            `SUMMARIZE operation requires at least one READ operation first`
          );
        }
        break;

      case "OUTPUT":
        // Ensure summary exists
        if (!context.variables.summary) {
          result.addError(
            `OUTPUT operation requires 'summary' variable from SUMMARIZE`
          );
        }
        break;

      case "CALL":
        // Validate CALL arguments
        if (!step.args.sub_task_description) {
          result.addError("CALL operation requires 'sub_task_description' argument");
        }
        if (!step.args.parameters || typeof step.args.parameters !== "object") {
          result.addError("CALL operation requires 'parameters' argument (object)");
        }
        break;

      default:
        // No preconditions for other operations
        break;
    }

    return result;
  }

  /**
   * Validate result after executing a step.
   */
  validateResult(
    step: Step,
    result: any,
    context: ExecutionContext
  ): ValidationResult {
    const resultValidation = new ValidationResult(true);

    switch (step.op) {
      case "SEARCH":
        // Ensure result has query and results array
        if (!result || typeof result !== "object") {
          resultValidation.addError("SEARCH result must be an object");
          break;
        }
        if (!result.results || !Array.isArray(result.results)) {
          resultValidation.addError("SEARCH result must include 'results' array");
        }
        break;

      case "READ":
        // Ensure result has content
        if (!result || typeof result !== "object") {
          resultValidation.addError("READ result must be an object");
          break;
        }
        if (!result.content) {
          resultValidation.addError("READ result must include 'content'");
        }
        break;

      case "VERIFY":
        // Ensure result is boolean
        if (typeof result !== "boolean") {
          resultValidation.addError("VERIFY result must be a boolean");
        }
        break;

      case "SUMMARIZE":
        // Ensure result is string
        if (typeof result !== "string") {
          resultValidation.addError("SUMMARIZE result must be a string");
        }
        if (!result || result.trim().length === 0) {
          resultValidation.addError("SUMMARIZE result cannot be empty");
        }
        break;

      case "OUTPUT":
        // Ensure result is object with status
        if (!result || typeof result !== "object") {
          resultValidation.addError("OUTPUT result must be an object");
          break;
        }
        if (result.status !== "completed") {
          resultValidation.addError("OUTPUT result must have status 'completed'");
        }
        break;

      case "HALT":
        // Ensure result is object with reason
        if (!result || typeof result !== "object") {
          resultValidation.addError("HALT result must be an object");
          break;
        }
        if (!result.reason) {
          resultValidation.addError("HALT result must include 'reason'");
        }
        break;

      case "CALL":
        // Ensure result is object with required fields
        if (!result || typeof result !== "object") {
          resultValidation.addError("CALL result must be an object");
          break;
        }
        if (typeof result.success !== "boolean") {
          resultValidation.addError("CALL result must include 'success' boolean");
        }
        if (!result.sub_task_id) {
          resultValidation.addError("CALL result must include 'sub_task_id'");
        }
        break;

      default:
        resultValidation.addError(`Unknown operation: ${step.op}`);
        break;
    }

    return resultValidation;
  }

  /**
   * Validate context state.
   */
  validateContext(context: ExecutionContext): ValidationResult {
    const result = new ValidationResult(true);

    // Ensure variables, artifacts, and messages are objects/arrays
    if (typeof context.variables !== "object" || context.variables === null) {
      result.addError("Context variables must be an object");
    }

    if (typeof context.artifacts !== "object" || context.artifacts === null) {
      result.addError("Context artifacts must be an object");
    }

    if (!Array.isArray(context.messages)) {
      result.addError("Context messages must be an array");
    }

    return result;
  }
}

// Export singleton instance
export const runtimeValidator = new RuntimeValidator();
