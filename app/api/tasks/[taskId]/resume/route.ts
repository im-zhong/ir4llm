/**
 * Resume task API - Resume a paused task.
 */

import { NextRequest, NextResponse } from "next/server";

import { taskService } from "@/lib/services";

/**
 * POST /api/tasks/[taskId]/resume - Resume task.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);
    const body = await request.json();
    const { checkpoint_id } = body;

    const taskState = await taskService.resumeTask(taskId, checkpoint_id);

    return NextResponse.json({
      task_id: taskId,
      status: taskState.status,
      current_step: taskState.current_step,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error resuming task:", error);

    if (message.includes("Cannot resume") || message.includes("not found")) {
      return NextResponse.json(
        { error: message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
