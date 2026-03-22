/**
 * Events API - Get task events.
 */

import { NextRequest, NextResponse } from "next/server";

import { getEventRepository } from "@/lib/api-helpers";

/**
 * GET /api/tasks/[taskId]/events - Get event log.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await Promise.resolve(params);

    // Get query params
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "100", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    const eventRepository = await getEventRepository();
    const events = eventRepository.getEventsPaginated(taskId, offset, limit);

    return NextResponse.json({
      events: events.map(e => ({
        event_id: e.event_id,
        task_id: e.task_id,
        step_id: e.step_id,
        type: e.type,
        payload: e.payload,
        timestamp: e.timestamp.toISOString(),
      })),
      total: events.length,
      offset,
      limit,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error getting events:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
