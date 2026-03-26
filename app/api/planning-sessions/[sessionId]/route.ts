/**
 * Planning Session API - Get, update, and delete individual planning sessions.
 */

import { NextRequest, NextResponse } from "next/server";
import { planningSessionRepository } from "@/lib/repositories";
import type { PlanningSession } from "@/lib/models";

/**
 * GET /api/planning-sessions/[sessionId] - Get a planning session by ID.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  try {
    const session = planningSessionRepository.getSession(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: "Planning session not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      session_id: session.session_id,
      task_id: session.task_id,
      user_goal: session.user_goal,
      conversation_history: session.conversation_history,
      graph_snapshot: session.graph_snapshot,
      variables: session.variables,
      phase: session.phase,
      created_at: session.created_at.toISOString(),
      updated_at: session.updated_at.toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error getting planning session:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/planning-sessions/[sessionId] - Update a planning session.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  try {
    const existingSession = planningSessionRepository.getSession(sessionId);

    if (!existingSession) {
      return NextResponse.json(
        { error: "Planning session not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      conversation_history,
      graph_snapshot,
      variables,
      phase,
    } = body;

    // Update session with provided fields
    const updatedSession: PlanningSession = {
      ...existingSession,
      conversation_history: conversation_history ?? existingSession.conversation_history,
      graph_snapshot: graph_snapshot ?? existingSession.graph_snapshot,
      variables: variables ?? existingSession.variables,
      phase: phase ?? existingSession.phase,
      updated_at: new Date(),
    };

    planningSessionRepository.updateSession(updatedSession);

    return NextResponse.json({
      session_id: updatedSession.session_id,
      task_id: updatedSession.task_id,
      user_goal: updatedSession.user_goal,
      conversation_history: updatedSession.conversation_history,
      graph_snapshot: updatedSession.graph_snapshot,
      variables: updatedSession.variables,
      phase: updatedSession.phase,
      created_at: updatedSession.created_at.toISOString(),
      updated_at: updatedSession.updated_at.toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error updating planning session:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/planning-sessions/[sessionId] - Delete a planning session.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;
  try {
    const success = planningSessionRepository.deleteSession(sessionId);

    if (!success) {
      return NextResponse.json(
        { error: "Planning session not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error deleting planning session:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
