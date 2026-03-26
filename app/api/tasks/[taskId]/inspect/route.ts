/**
 * Inspect task API - Get detailed task inspection.
 */

import { NextRequest, NextResponse } from "next/server";

import { getTaskService } from "@/lib/api-helpers";

/**
 * GET /api/tasks/[taskId]/inspect - Get detailed inspection.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    const taskService = await getTaskService();
    const inspection = await taskService.inspectTask(taskId);

    return NextResponse.json({
      task: inspection.task,
      task_state: inspection.taskState,
      plan: inspection.plan,
      graph: inspection.graph,
      step_states: inspection.stepStates,
      events: inspection.events.map(e => ({
        event_id: e.event_id,
        task_id: e.task_id,
        step_id: e.step_id,
        type: e.type,
        payload: e.payload,
        timestamp: e.timestamp.toISOString(),
      })),
      checkpoints: inspection.checkpoints.map(c => ({
        checkpoint_id: c.checkpoint_id,
        task_id: c.task_id,
        step_id: c.step_id,
        created_at: c.created_at.toISOString(),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error inspecting task:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
