/**
 * Task details API - Get task details.
 */

import { NextRequest, NextResponse } from "next/server";

import { getTaskRepository, getPlanRepository } from "@/lib/api-helpers";

/**
 * GET /api/tasks/[taskId] - Get task details.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    const taskRepository = await getTaskRepository();
    const planRepository = await getPlanRepository();

    const task = taskRepository.getTask(taskId);
    if (!task) {
      return NextResponse.json(
        { error: "Task not found" },
        { status: 404 }
      );
    }

    const taskState = taskRepository.getTaskState(taskId);
    const plan = planRepository.getPlan(taskId);

    return NextResponse.json({
      task: {
        task_id: task.task_id,
        user_input: task.user_input,
        constraints: task.constraints,
        created_at: task.created_at.toISOString(),
      },
      task_state: taskState ? {
        task_id: taskState.task_id,
        status: taskState.status,
        current_step: taskState.current_step,
        created_at: taskState.created_at.toISOString(),
        updated_at: taskState.updated_at.toISOString(),
      } : null,
      plan: plan ? {
        task_id: plan.task_id,
        steps: plan.steps,
        created_at: plan.created_at.toISOString(),
      } : null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error getting task:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
