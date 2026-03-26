/**
 * Tasks API - Create and list tasks.
 */

import { NextRequest, NextResponse } from "next/server";
import { getTaskService, getTaskRepository } from "@/lib/api-helpers";

/**
 * POST /api/tasks - Create a new task.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_input, constraints, plan_type } = body;

    if (!user_input || typeof user_input !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid user_input" },
        { status: 400 }
      );
    }

    const taskService = await getTaskService();
    const task = await taskService.createTask(user_input, constraints);

    return NextResponse.json(
      {
        task_id: task.task_id,
        status: "pending",
        plan_type: task.plan_type,
        created_at: task.created_at.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error creating task:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/tasks - List all tasks.
 */
export async function GET() {
  try {
    const taskRepository = await getTaskRepository();
    const tasks = taskRepository.listTasks();

    return NextResponse.json({
      tasks: tasks.map((t) => ({
        task_id: t.task_id,
        user_input: t.user_input,
        constraints: t.constraints,
        plan_type: t.plan_type,
        created_at: t.created_at.toISOString(),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error listing tasks:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
