/**
 * Plan compiler with LLM integration.
 */

import type { Plan } from "../models";
import { PlanImpl } from "../models";
import { llmClient } from "../llm/client";
import { planValidator } from "../validators";

/**
 * Plan compilation result with retry information.
 */
export interface CompileResult {
  plan: Plan;
  attempts: number;
  errors: string[];
}

/**
 * Maximum retry attempts for plan generation.
 */
const MAX_RETRY_ATTEMPTS = 3;

/**
 * Plan compiler with LLM integration and validation.
 */
export class PlanCompiler {
  /**
   * Compile a plan from natural language input.
   */
  async compile(userInput: string, taskId: string): Promise<CompileResult> {
    const errors: string[] = [];
    let attempts = 0;

    while (attempts < MAX_RETRY_ATTEMPTS) {
      attempts++;

      try {
        // Generate plan using LLM
        const plan = await llmClient.generatePlan(userInput, taskId);

        // Validate plan
        const validation = planValidator.validate(plan);

        if (validation.is_valid) {
          return {
            plan,
            attempts,
            errors: [],
          };
        }

        // Add validation errors
        errors.push(...validation.errors);

        // If this is the last attempt, return the invalid plan with errors
        if (attempts >= MAX_RETRY_ATTEMPTS) {
          return {
            plan,
            attempts,
            errors,
          };
        }

        // For retry, we would need to feed the errors back to the LLM
        // For now, we'll just retry with a warning
        console.warn(`Plan validation failed (attempt ${attempts}):`, validation.errors);

      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(message);

        if (attempts >= MAX_RETRY_ATTEMPTS) {
          throw new Error(`Failed to compile plan after ${attempts} attempts: ${errors.join("; ")}`);
        }
      }
    }

    throw new Error("Failed to compile plan: Maximum retry attempts exceeded");
  }
}

// Export singleton instance
export const planCompiler = new PlanCompiler();
