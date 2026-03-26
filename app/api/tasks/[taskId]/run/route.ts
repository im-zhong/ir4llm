/**
 * Run task API - Execute a task.
 */

import { NextRequest, NextResponse } from "next/server";

import { taskService } from "@/lib/services";

/**
 * POST /api/tasks/[taskId]/run - Execute task.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    // Run task in background
    // Note: In production, you might want to use a proper job queue
    const result = await taskService.runTask(taskId);

    return NextResponse.json({
      task_id: taskId,
      status: result.taskState.status,
      plan_type: result.plan_type,
      current_step: result.taskState.current_step,
      current_node: result.current_node,
      events_count: result.events.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error running task:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
