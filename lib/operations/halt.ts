/**
 * HALT operation implementation.
 */

import type { ExecutionContext } from "../models";

/**
 * Execute HALT operation.
 */
export async function opHalt(
  _context: ExecutionContext,
  args: Record<string, any>
): Promise<Record<string, any>> {
  const reason = args.reason;

  if (!reason || typeof reason !== "string") {
    throw new Error("HALT operation requires 'reason' argument (string)");
  }

  return {
    status: "halted",
    reason,
  };
}
