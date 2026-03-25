/**
 * CHAT operation implementation.
 */

import type { ExecutionContext } from "../models";
import { llmClient } from "../llm/client";

/**
 * Execute CHAT operation.
 */
export async function opChat(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<string> {
  const prompt = args.prompt;

  if (!prompt || typeof prompt !== "string") {
    throw new Error("CHAT operation requires 'prompt' argument (string)");
  }

  // Use LLM client to generate text
  const response = await llmClient.generateText(prompt);

  return response;
}
