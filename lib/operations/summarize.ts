/**
 * SUMMARIZE operation implementation.
 */

import type { ExecutionContext } from "../models";

/**
 * Execute SUMMARIZE operation.
 */
export async function opSummarize(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<string> {
  const style = args.style || "default";

  // Collect all read documents
  const documents: string[] = [];
  for (const [key, value] of Object.entries(context.variables)) {
    if (key.startsWith("read_")) {
      if (typeof value === "object" && value !== null && "content" in value) {
        documents.push(value.content as string);
      }
    }
  }

  if (documents.length === 0) {
    throw new Error("SUMMARIZE operation requires at least one READ operation first");
  }

  // For now, create a simple summary
  // In production, this would use an LLM or NLP library
  let summary = `Summary (${style} style):\n\n`;
  summary += `Based on ${documents.length} documents:\n`;
  for (let i = 0; i < documents.length; i++) {
    const doc = documents[i];
    summary += `${i + 1}. ${doc.substring(0, 100)}...\n`;
  }

  return summary;
}
