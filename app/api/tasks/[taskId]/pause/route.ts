/**
 * Pause task API - Pause a running task.
 */

import { NextRequest, NextResponse } from "next/server";

import { taskService } from "@/lib/services";

/**
 * POST /api/tasks/[taskId]/pause - Pause task.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    const taskState = await taskService.pauseTask(taskId);

    return NextResponse.json({
      task_id: taskId,
      status: taskState.status,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error pausing task:", error);

    if (message.includes("Cannot pause")) {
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
