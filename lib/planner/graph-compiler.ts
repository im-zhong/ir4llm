/**
 * Graph compiler with LLM integration.
 */

import type { GraphIR } from "../models";
import { GraphIRImpl } from "../models";
import { llmClient } from "../llm/client";
import { graphValidator } from "../validators";

/**
 * Graph compilation result with retry information.
 */
export interface GraphCompileResult {
  graph: GraphIR;
  attempts: number;
  errors: string[];
}

/**
 * Maximum retry attempts for graph generation.
 */
const MAX_RETRY_ATTEMPTS = 3;

/**
 * Graph compiler with LLM integration and validation.
 */
export class GraphCompiler {
  /**
   * Compile a graph from natural language input.
   */
  async compile(userInput: string, taskId: string): Promise<GraphCompileResult> {
    const errors: string[] = [];
    let attempts = 0;

    while (attempts < MAX_RETRY_ATTEMPTS) {
      attempts++;

      try {
        // Generate graph using LLM
        const graph = await llmClient.generateGraph(userInput, taskId);

        // Validate graph
        const validation = graphValidator.validate(graph);

        if (validation.is_valid) {
          return {
            graph,
            attempts,
            errors: [],
          };
        }

        // Add validation errors
        errors.push(...validation.errors);

        // If this is the last attempt, return the invalid graph with errors
        if (attempts >= MAX_RETRY_ATTEMPTS) {
          return {
            graph,
            attempts,
            errors,
          };
        }

        // For retry, we would need to feed the errors back to the LLM
        // For now, we'll just retry with a warning
        console.warn(`Graph validation failed (attempt ${attempts}):`, validation.errors);

      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        errors.push(message);

        if (attempts >= MAX_RETRY_ATTEMPTS) {
          throw new Error(`Failed to compile graph after ${attempts} attempts: ${errors.join("; ")}`);
        }
      }
    }

    throw new Error("Failed to compile graph: Maximum retry attempts exceeded");
  }
}

// Export singleton instance
export const graphCompiler = new GraphCompiler();
