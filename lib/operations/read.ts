/**
 * READ operation implementation.
 */

import type { ExecutionContext } from "../models";

/**
 * Execute READ operation.
 */
export async function opRead(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<Record<string, any>> {
  const sourceId = args.source_id;

  if (!sourceId || typeof sourceId !== "string") {
    throw new Error("READ operation requires 'source_id' argument (string)");
  }

  // Get search results from context
  const searchKey = `search_${sourceId}`;
  if (!(searchKey in context.variables)) {
    throw new Error(`Source '${sourceId}' not found in search results`);
  }

  // For now, simulate reading content
  // In production, fetch actual content from URL
  return {
    source_id: sourceId,
    title: `Document for ${sourceId}`,
    content: `This is the content for source ${sourceId}. It contains relevant information about the query.`,
  };
}
