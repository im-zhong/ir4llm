/**
 * Answer Processing API - Process user answers and update graph.
 */

import { NextRequest, NextResponse } from "next/server";
import { planningSessionRepository } from "@/lib/repositories";
import { llmClient } from "@/lib/llm";
import type { PlanningSession, ConversationMessage, Answer } from "@/lib/models";

/**
 * POST /api/planning-sessions/[sessionId]/answer - Process user answer.
 */
export async function POST(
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

    const body = await request.json();
    const { question_id, answer } = body;

    if (!question_id || typeof question_id !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid question_id" },
        { status: 400 }
      );
    }

    if (answer === undefined || answer === null) {
      return NextResponse.json(
        { error: "Missing answer" },
        { status: 400 }
      );
    }

    // Get the last question from conversation
    const lastMessage = session.conversation_history[session.conversation_history.length - 1];
    const question = lastMessage?.question;

    if (!question || question.id !== question_id) {
      return NextResponse.json(
        { error: "Invalid question_id or question expired" },
        { status: 400 }
      );
    }

    // Process answer with LLM
    const processData = await llmClient.processPlanAnswer(
      session.user_goal,
      session.graph_snapshot,
      session.variables,
      question,
      answer
    );

    // Check for errors
    if (processData.errors && processData.errors.length > 0) {
      return NextResponse.json(
        { errors: processData.errors },
        { status: 400 }
      );
    }

    // Create answer message
    const answerMessage: ConversationMessage = {
      role: "user",
      content: Array.isArray(answer) ? answer.join(", ") : String(answer),
      timestamp: new Date().toISOString(),
      answer: {
        question_id,
        answer,
        timestamp: new Date().toISOString(),
      },
    };

    // Create assistant message with response
    const assistantMessage: ConversationMessage = {
      role: "assistant",
      content: processData.message,
      timestamp: new Date().toISOString(),
      graph_update: {
        type: "nodes_modified",
        affected_ids: Object.keys(processData.graph_snapshot.nodes),
        description: processData.message,
      },
    };

    // Update session
    const updatedSession: PlanningSession = {
      ...session,
      conversation_history: [...session.conversation_history, answerMessage, assistantMessage],
      graph_snapshot: processData.graph_snapshot,
      variables: processData.variables,
      updated_at: new Date(),
    };

    planningSessionRepository.updateSession(updatedSession);

    return NextResponse.json({
      session_id: updatedSession.session_id,
      message: processData.message,
      graph_snapshot: processData.graph_snapshot,
      variables: processData.variables,
      is_complete: processData.is_complete,
      phase: updatedSession.phase,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error processing answer:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
