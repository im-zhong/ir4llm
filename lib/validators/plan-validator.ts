/**
 * Plan validation - pure code-based validation without LLM.
 */

import type { Plan, Step } from "../models";

/**
 * Validation result with success flag and error messages.
 */
export class ValidationResult {
  is_valid: boolean;
  errors: string[];

  constructor(isValid: boolean = true, errors: string[] = []) {
    this.is_valid = isValid;
    this.errors = errors;
  }

  addError(error: string): void {
    this.errors.push(error);
    this.is_valid = false;
  }

  merge(other: ValidationResult): void {
    if (!other.is_valid) {
      this.is_valid = false;
      this.errors.push(...other.errors);
    }
  }
}

/**
 * Validates plan structure and legality - pure code only.
 */
export class PlanValidator {
  private static readonly VALID_OPS = new Set([
    "SEARCH",
    "READ",
    "VERIFY",
    "SUMMARIZE",
    "OUTPUT",
    "HALT",
    "CHAT",
    "TOOL",
    "CALL",
  ]);

  /**
   * Run all validation checks on a plan.
   */
  validate(plan: Plan): ValidationResult {
    const result = new ValidationResult(true);

    // Run all validations
    this._validateSchema(plan, result);
    this._validateActions(plan, result);
    this._validateOrdering(plan, result);
    this._validateDependencies(plan, result);
    this._validateControlFlow(plan, result);

    return result;
  }

  /**
   * Validate schema.
   */
  private _validateSchema(plan: Plan, result: ValidationResult): void {
    // Check that plan has required fields
    if (!plan.task_id) {
      result.addError("Plan missing task_id");
    }

    if (!plan.steps || !Array.isArray(plan.steps)) {
      result.addError("Plan missing or invalid steps array");
      return;
    }

    // Validate each step
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      if (!step.id) {
        result.addError(`Step at index ${i} missing id`);
      }
      if (!step.op) {
        result.addError(`Step ${step.id || i} missing op`);
      }
      if (!step.args || typeof step.args !== "object") {
        result.addError(`Step ${step.id || i} missing or invalid args`);
      }
    }
  }

  /**
   * Validate that all actions are valid operations.
   */
  private _validateActions(plan: Plan, result: ValidationResult): void {
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];

      if (!PlanValidator.VALID_OPS.has(step.op)) {
        result.addError(
          `Step ${step.id} has invalid op '${step.op}'. ` +
            `Valid ops: ${Array.from(PlanValidator.VALID_OPS).join(", ")}`
        );
      }

      // Check required arguments based on operation
      switch (step.op) {
        case "SEARCH":
          if (!step.args.query) {
            result.addError(`Step ${step.id} (SEARCH) missing required arg 'query'`);
          }
          break;
        case "READ":
          if (!step.args.source_id) {
            result.addError(`Step ${step.id} (READ) missing required arg 'source_id'`);
          }
          break;
        case "VERIFY":
          if (step.args.min_sources === undefined) {
            result.addError(`Step ${step.id} (VERIFY) missing required arg 'min_sources'`);
          }
          break;
        case "CHAT":
          if (!step.args.prompt) {
            result.addError(`Step ${step.id} (CHAT) missing required arg 'prompt'`);
          }
          break;
        case "HALT":
          if (!step.args.reason) {
            result.addError(`Step ${step.id} (HALT) missing required arg 'reason'`);
          }
          break;
        case "TOOL":
          if (!step.args.tool_type) {
            result.addError(`Step ${step.id} (TOOL) missing required arg 'tool_type'`);
          }
          if (!step.args.tool_definition) {
            result.addError(`Step ${step.id} (TOOL) missing required arg 'tool_definition'`);
          }
          // Validate tool_type is allowed
          const allowedTypes = ["cli", "code", "api", "file_ops"];
          if (step.args.tool_type && !allowedTypes.includes(step.args.tool_type)) {
            result.addError(`Step ${step.id} (TOOL) has invalid tool_type '${step.args.tool_type}'. Allowed: ${allowedTypes.join(", ")}`);
          }
          break;
        case "CALL":
          if (!step.args.sub_task_description) {
            result.addError(`Step ${step.id} (CALL) missing required arg 'sub_task_description'`);
          }
          if (!step.args.parameters || typeof step.args.parameters !== "object") {
            result.addError(`Step ${step.id} (CALL) missing required arg 'parameters' (object)`);
          }
          // Validate on_failure_action if provided
          if (step.args.on_failure_action && !["error", "fallback", "continue"].includes(step.args.on_failure_action)) {
            result.addError(`Step ${step.id} (CALL) has invalid on_failure_action '${step.args.on_failure_action}'. Allowed: error, fallback, continue`);
          }
          break;
      }
    }
  }

  /**
   * Validate execution order constraints.
   */
  private _validateOrdering(plan: Plan, result: ValidationResult): void {
    if (!plan.steps || plan.steps.length === 0) {
      result.addError("Plan has no steps");
      return;
    }

    const lastStep = plan.steps[plan.steps.length - 1];

    // Check if OUTPUT or HALT is last
    if (lastStep.op !== "OUTPUT" && lastStep.op !== "HALT") {
      result.addError(
        `Last step must be OUTPUT or HALT, but is '${lastStep.op}'`
      );
    }

    // Check VERIFY ordering
    const verifySteps = plan.steps.filter((s) => s.op === "VERIFY");

    for (const verifyStep of verifySteps) {
      const verifyIdx = plan.steps.indexOf(verifyStep);

      if (verifyIdx === 0) {
        result.addError(`Step ${verifyStep.id} (VERIFY) cannot be first step`);
        continue;
      }

      const hasReadBefore = plan.steps
        .slice(0, verifyIdx)
        .some((s) => s.op === "READ");

      if (!hasReadBefore) {
        result.addError(
          `Step ${verifyStep.id} (VERIFY) must come after at least one READ`
        );
      }
    }

    // Check HALT ordering (no steps after HALT)
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      if (step.op === "HALT" && i < plan.steps.length - 1) {
        result.addError(
          `Step ${step.id} (HALT) must be last step, but there are steps after it`
        );
      }
    }
  }

  /**
   * Validate that READ steps reference existing SEARCH results.
   */
  private _validateDependencies(plan: Plan, result: ValidationResult): void {
    const searchResults = new Set<string>();

    // Track SEARCH operations
    for (const step of plan.steps) {
      if (step.op === "SEARCH") {
        searchResults.add(step.id);
      }
    }

    // Validate READ operations
    for (const step of plan.steps) {
      if (step.op === "READ") {
        const sourceId = step.args.source_id;
        if (sourceId && !searchResults.has(sourceId)) {
          result.addError(
            `Step ${step.id} (READ) references source_id '${sourceId}' ` +
              `which is not a valid SEARCH step ID`
          );
        }
      }
    }
  }

  /**
   * Validate control flow references.
   */
  private _validateControlFlow(plan: Plan, result: ValidationResult): void {
    const stepIds = new Set(plan.steps.map((s) => s.id));

    for (const step of plan.steps) {
      // Validate on_success reference
      if (step.on_success && !stepIds.has(step.on_success)) {
        result.addError(
          `Step ${step.id} on_success references unknown step '${step.on_success}'`
        );
      }

      // Validate on_failure reference
      if (step.on_failure && !stepIds.has(step.on_failure)) {
        result.addError(
          `Step ${step.id} on_failure references unknown step '${step.on_failure}'`
        );
      }

      // OUTPUT and HALT should not have successors
      if (step.op === "OUTPUT" || step.op === "HALT") {
        if (step.on_success || step.on_failure) {
          result.addError(
            `Step ${step.id} (${step.op}) should not have on_success or on_failure`
          );
        }
      }
    }
  }
}

// Export singleton instance
export const planValidator = new PlanValidator();
