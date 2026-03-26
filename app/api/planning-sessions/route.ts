/**
 * Planning Sessions API - Create and list planning sessions.
 */

import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { planningSessionRepository } from "@/lib/repositories";
import type { PlanningSession, ConversationMessage } from "@/lib/models";

/**
 * POST /api/planning-sessions - Create a new planning session.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_goal, task_id } = body;

    if (!user_goal || typeof user_goal !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid user_goal" },
        { status: 400 }
      );
    }

    if (!task_id || typeof task_id !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid task_id" },
        { status: 400 }
      );
    }

    const sessionId = randomUUID();
    const now = new Date();

    // Create initial conversation history with user's goal
    const conversationHistory: ConversationMessage[] = [
      {
        role: "user",
        content: user_goal,
        timestamp: now.toISOString(),
      },
    ];

    // Create planning session
    const session: PlanningSession = {
      session_id: sessionId,
      task_id,
      user_goal,
      conversation_history: conversationHistory,
      graph_snapshot: {
        nodes: {},
        edges: [],
      },
      variables: {},
      phase: "planning",
      created_at: now,
      updated_at: now,
    };

    planningSessionRepository.createSession(session);

    return NextResponse.json(
      {
        session_id: session.session_id,
        task_id: session.task_id,
        user_goal: session.user_goal,
        phase: session.phase,
        created_at: session.created_at.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error creating planning session:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

/**
 * GET /api/planning-sessions - List all planning sessions.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phase = searchParams.get("phase") as "planning" | "executing" | "completed" | null;

    let sessions;
    if (phase && ["planning", "executing", "completed"].includes(phase)) {
      sessions = planningSessionRepository.listSessionsByPhase(phase);
    } else {
      sessions = planningSessionRepository.listSessions();
    }

    return NextResponse.json({
      sessions: sessions.map((s) => ({
        session_id: s.session_id,
        task_id: s.task_id,
        user_goal: s.user_goal,
        phase: s.phase,
        created_at: s.created_at.toISOString(),
        updated_at: s.updated_at.toISOString(),
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error listing planning sessions:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
