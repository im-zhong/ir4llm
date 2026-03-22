/**
 * Checkpoints API - List task checkpoints.
 */

import { NextRequest, NextResponse } from "next/server";

import { checkpointRepository } from "@/lib/repositories";

/**
 * GET /api/tasks/[taskId]/checkpoints - List checkpoints.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    const checkpoints = checkpointRepository.listCheckpoints(taskId);

    return NextResponse.json({
      checkpoints: checkpoints.map(c => ({
        checkpoint_id: c.checkpoint_id,
        task_id: c.task_id,
        step_id: c.step_id,
        created_at: c.created_at.toISOString(),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error listing checkpoints:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
