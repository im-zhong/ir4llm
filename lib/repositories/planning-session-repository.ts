/**
 * Planning session repository for plan mode persistence.
 */

import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "../db";
import { planningSessions } from "../db/schema";
import type { PlanningSession as PlanningSessionModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { PlanningSession } from "../models/plan-mode";
import { PlanningSessionImpl } from "../models/plan-mode";

/**
 * Convert database PlanningSession model to domain model.
 */
function planningSessionToDomain(session: PlanningSessionModel): PlanningSession {
  return new PlanningSessionImpl(
    session.session_id,
    session.task_id,
    session.user_goal,
    session.conversation_history,
    session.graph_snapshot,
    session.variables,
    session.phase,
    new Date(session.created_at),
    new Date(session.updated_at)
  );
}

/**
 * Convert domain PlanningSession to database model.
 */
function planningSessionToDatabase(session: PlanningSession): PlanningSessionModel {
  return {
    session_id: session.session_id,
    task_id: session.task_id,
    user_goal: session.user_goal,
    conversation_history: session.conversation_history,
    graph_snapshot: session.graph_snapshot,
    variables: session.variables,
    phase: session.phase,
    created_at: session.created_at.toISOString(),
    updated_at: session.updated_at.toISOString(),
  };
}

/**
 * Repository for planning session operations.
 */
export class PlanningSessionRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Create a new planning session.
   */
  createSession(session: PlanningSession): PlanningSession {
    const dbSession = planningSessionToDatabase(session);
    this.db.insert(planningSessions).values(dbSession).run();
    return session;
  }

  /**
   * Get a planning session by ID.
   */
  getSession(sessionId: string): PlanningSession | null {
    const result = this.db
      .select()
      .from(planningSessions)
      .where(eq(planningSessions.session_id, sessionId))
      .get();
    return result ? planningSessionToDomain(result) : null;
  }

  /**
   * Get planning sessions by task ID.
   */
  getSessionsByTaskId(taskId: string): PlanningSession[] {
    const results = this.db
      .select()
      .from(planningSessions)
      .where(eq(planningSessions.task_id, taskId))
      .orderBy(desc(planningSessions.created_at))
      .all();
    return results.map(planningSessionToDomain);
  }

  /**
   * Update a planning session.
   */
  updateSession(session: PlanningSession): PlanningSession {
    const dbSession = planningSessionToDatabase(session);
    this.db
      .update(planningSessions)
      .set({
        user_goal: dbSession.user_goal,
        conversation_history: dbSession.conversation_history,
        graph_snapshot: dbSession.graph_snapshot,
        variables: dbSession.variables,
        phase: dbSession.phase,
        updated_at: dbSession.updated_at,
      })
      .where(eq(planningSessions.session_id, session.session_id))
      .run();
    return session;
  }

  /**
   * Delete a planning session.
   */
  deleteSession(sessionId: string): boolean {
    const result = this.db
      .delete(planningSessions)
      .where(eq(planningSessions.session_id, sessionId))
      .run();
    return result.changes > 0;
  }

  /**
   * Get the active (planning or executing) session for a task.
   */
  getActiveSession(taskId: string): PlanningSession | null {
    const result = this.db
      .select()
      .from(planningSessions)
      .where(
        and(
          eq(planningSessions.task_id, taskId),
          // Filter sessions that are still in planning or executing phase
          // This is a simplified check - you might want to be more specific
          // by checking phase is not 'completed'
        )
      )
      .orderBy(desc(planningSessions.created_at))
      .get();

    if (!result) return null;

    const session = planningSessionToDomain(result);
    // Return only if session is still active (not completed)
    return session.phase !== "completed" ? session : null;
  }

  /**
   * List all planning sessions.
   */
  listSessions(): PlanningSession[] {
    const results = this.db
      .select()
      .from(planningSessions)
      .orderBy(desc(planningSessions.created_at))
      .all();
    return results.map(planningSessionToDomain);
  }

  /**
   * List sessions by phase.
   */
  listSessionsByPhase(phase: "planning" | "executing" | "completed"): PlanningSession[] {
    const results = this.db
      .select()
      .from(planningSessions)
      .where(eq(planningSessions.phase, phase))
      .orderBy(desc(planningSessions.created_at))
      .all();
    return results.map(planningSessionToDomain);
  }
}

// Export singleton instance
export const planningSessionRepository = new PlanningSessionRepository(db);
