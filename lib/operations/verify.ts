/**
 * VERIFY operation implementation.
 */

import type { ExecutionContext } from "../models";

/**
 * Execute VERIFY operation.
 */
export async function opVerify(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<boolean> {
  const minSources = args.min_sources;

  if (minSources === undefined || typeof minSources !== "number") {
    throw new Error("VERIFY operation requires 'min_sources' argument (number)");
  }

  // Count read sources
  const readCount = Object.keys(context.variables).filter((k) => k.startsWith("read_")).length;

  return readCount >= minSources;
}
