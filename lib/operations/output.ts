/**
 * OUTPUT operation implementation.
 */

import type { ExecutionContext } from "../models";

/**
 * Execute OUTPUT operation.
 */
export async function opOutput(
  context: ExecutionContext,
  _args: Record<string, any>
): Promise<Record<string, any>> {
  // Try to get summary from context
  const summary = context.variables.summary;

  // If no summary, try to use search results or other context
  const result = summary ||
                 context.artifacts.summary ||
                 JSON.stringify(context.artifacts, null, 2) ||
                 "No results generated";

  return {
    summary: result,
    status: "completed",
  };
}
