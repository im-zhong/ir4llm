/**
 * Plan Mode models for conversational graph building.
 */

import type { GraphStructure } from "./graph";

/**
 * Question types for plan mode.
 */
export type QuestionType = "single-choice" | "multiple-choice" | "boolean" | "text";

/**
 * Question interface for plan mode.
 */
export interface Question {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[];
  context?: string;
  required: boolean;
}

/**
 * Answer interface for plan mode.
 */
export interface Answer {
  question_id: string;
  answer: string | string[] | boolean;
  timestamp: string;
}

/**
 * Conversation message interface.
 */
export interface ConversationMessage {
  role: "assistant" | "user";
  content: string;
  timestamp: string;
  question?: Question;
  answer?: Answer;
  graph_update?: GraphUpdate;
}

/**
 * Graph update notification.
 */
export interface GraphUpdate {
  type: "nodes_added" | "nodes_modified" | "nodes_deleted" | "edges_added" | "edges_deleted";
  affected_ids: string[];
  description: string;
}

/**
 * Planning session interface.
 */
export interface PlanningSession {
  session_id: string;
  task_id: string;
  user_goal: string;
  conversation_history: ConversationMessage[];
  graph_snapshot: GraphStructure;
  variables: Record<string, any>;
  phase: "planning" | "executing" | "completed";
  created_at: Date;
  updated_at: Date;
}

/**
 * Planning session implementation.
 */
export class PlanningSessionImpl implements PlanningSession {
  constructor(
    public session_id: string,
    public task_id: string,
    public user_goal: string,
    public conversation_history: ConversationMessage[],
    public graph_snapshot: GraphStructure,
    public variables: Record<string, any>,
    public phase: "planning" | "executing" | "completed",
    public created_at: Date,
    public updated_at: Date
  ) {}

  toJSON(): Record<string, any> {
    return {
      session_id: this.session_id,
      task_id: this.task_id,
      user_goal: this.user_goal,
      conversation_history: this.conversation_history,
      graph_snapshot: this.graph_snapshot,
      variables: this.variables,
      phase: this.phase,
      created_at: this.created_at.toISOString(),
      updated_at: this.updated_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): PlanningSessionImpl {
    return new PlanningSessionImpl(
      data.session_id,
      data.task_id,
      data.user_goal,
      data.conversation_history,
      data.graph_snapshot,
      data.variables,
      data.phase,
      new Date(data.created_at),
      new Date(data.updated_at)
    );
  }
}
