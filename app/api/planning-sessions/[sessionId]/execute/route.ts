/**
 * Execution API - Transition to execution mode and run graph.
 */

import { NextRequest, NextResponse } from "next/server";
import { planningSessionRepository } from "@/lib/repositories";
import { taskService } from "@/lib/services";
import { graphEngine } from "@/lib/engine/graph-engine";
import type { PlanningSession, GraphIR } from "@/lib/models";
import { GraphIRImpl } from "@/lib/models/graph";

/**
 * POST /api/planning-sessions/[sessionId]/execute - Execute the planned graph.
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

    if (session.phase === "completed") {
      return NextResponse.json(
        { error: "Session already completed" },
        { status: 400 }
      );
    }

    if (session.phase === "executing") {
      return NextResponse.json(
        { error: "Session already executing" },
        { status: 400 }
      );
    }

    // Validate graph structure
    const graphSnapshot = session.graph_snapshot;
    const nodes = Object.values(graphSnapshot.nodes);
    const edges = graphSnapshot.edges;

    if (nodes.length === 0) {
      return NextResponse.json(
        { error: "Graph is empty" },
        { status: 400 }
      );
    }

    // Check for START node
    const hasStartNode = nodes.some(n => n.type === "START");
    if (!hasStartNode) {
      return NextResponse.json(
        { error: "Graph must have exactly one START node" },
        { status: 400 }
      );
    }

    // Check for OUTPUT or HALT node
    const hasTerminalNode = nodes.some(n => n.type === "OUTPUT" || n.type === "HALT");
    if (!hasTerminalNode) {
      return NextResponse.json(
        { error: "Graph must have at least one OUTPUT or HALT node" },
        { status: 400 }
      );
    }

    // Create GraphIR from snapshot
    const graphIR: GraphIR = new GraphIRImpl(
      session.task_id,
      graphSnapshot,
      new Date()
    );

    // Transition session to executing phase
    const executingSession: PlanningSession = {
      ...session,
      phase: "executing",
      updated_at: new Date(),
    };

    planningSessionRepository.updateSession(executingSession);

    // Execute the graph asynchronously
    // We'll use a simple execution for now - in production you might want to
    // use a job queue or background worker
    executeGraphInBackground(sessionId, graphIR, session.variables);

    return NextResponse.json({
      session_id: executingSession.session_id,
      phase: executingSession.phase,
      status: "executing",
      message: "Graph execution started",
    }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error executing planning session:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

/**
 * Execute graph in background.
 * In a production environment, this should use a proper job queue.
 */
async function executeGraphInBackground(
  sessionId: string,
  graphIR: GraphIR,
  initialVariables: Record<string, any>
): Promise<void> {
  try {
    const context = {
      variables: initialVariables,
      artifacts: {},
      messages: [],
      current_node: null,
      iteration_count: 0,
      loop_stack: [],
    };

    const result = await graphEngine.executeGraph(graphIR, context);

    // Update session with execution results
    const session = planningSessionRepository.getSession(sessionId);
    if (session) {
      const completedSession = {
        ...session,
        phase: result.status === "completed" ? "completed" : "planning" as any,
        variables: context.variables,
        updated_at: new Date(),
      };

      planningSessionRepository.updateSession(completedSession);
    }
  } catch (error) {
    console.error("Error in background execution:", error);

    // Mark session as failed/return to planning
    const session = planningSessionRepository.getSession(sessionId);
    if (session) {
      const failedSession = {
        ...session,
        phase: "planning" as any,
        updated_at: new Date(),
      };

      planningSessionRepository.updateSession(failedSession);
    }
  }
}
