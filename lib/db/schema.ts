/**
 * Drizzle ORM schema matching Python SQLAlchemy models.
 */

import { text, sqliteTable, index } from "drizzle-orm/sqlite-core";

/**
 * Tasks table - stores user task definitions.
 */
export const tasks = sqliteTable(
  "tasks",
  {
    task_id: text("task_id").primaryKey(),
    user_input: text("user_input").notNull(),
    constraints: text("constraints", { mode: "json" }).notNull().$type<Record<string, any>>(),
    plan_type: text("plan_type").notNull().$type<"linear" | "graph">(),
    created_at: text("created_at").notNull(),
  },
  (table) => ({
    created_at_idx: index("tasks_created_at_idx").on(table.created_at),
  })
);

/**
 * Task states table - stores task execution states.
 */
export const taskStates = sqliteTable("task_states", {
  task_id: text("task_id").primaryKey(),
  status: text("status").notNull().$type<"pending" | "running" | "paused" | "failed" | "completed">(),
  current_step: text("current_step"),
  created_at: text("created_at").notNull(),
  updated_at: text("updated_at").notNull(),
});

/**
 * Plans table - stores execution plans.
 */
export const plans = sqliteTable("plans", {
  task_id: text("task_id").primaryKey(),
  steps: text("steps", { mode: "json" }).notNull().$type<any[]>(),
  created_at: text("created_at").notNull(),
});

/**
 * Events table - stores execution events.
 */
export const events = sqliteTable(
  "events",
  {
    event_id: text("event_id").primaryKey(),
    task_id: text("task_id").notNull(),
    step_id: text("step_id"),
    type: text("type")
      .notNull()
      .$type<
        | "TASK_CREATED"
        | "PLAN_COMPILED"
        | "STEP_STARTED"
        | "STEP_COMPLETED"
        | "STEP_FAILED"
        | "CHECKPOINT_CREATED"
        | "TASK_PAUSED"
        | "TASK_RESUMED"
        | "TASK_COMPLETED"
      >(),
    payload: text("payload", { mode: "json" }).notNull().$type<Record<string, any>>(),
    timestamp: text("timestamp").notNull(),
  },
  (table) => ({
    task_id_idx: index("events_task_id_idx").on(table.task_id),
    timestamp_idx: index("events_timestamp_idx").on(table.timestamp),
  })
);

/**
 * Checkpoints table - stores execution checkpoints.
 */
export const checkpoints = sqliteTable(
  "checkpoints",
  {
    checkpoint_id: text("checkpoint_id").primaryKey(),
    task_id: text("task_id").notNull(),
    step_id: text("step_id").notNull(),
    context_snapshot: text("context_snapshot", { mode: "json" })
      .notNull()
      .$type<Record<string, any>>(),
    step_states: text("step_states", { mode: "json" }).notNull().$type<Record<string, any>>(),
    created_at: text("created_at").notNull(),
  },
  (table) => ({
    task_id_idx: index("checkpoints_task_id_idx").on(table.task_id),
  })
);

/**
 * Contexts table - stores execution contexts.
 */
export const contexts = sqliteTable(
  "contexts",
  {
    task_id: text("task_id").primaryKey(),
    variables: text("variables", { mode: "json" })
      .notNull()
      .$type<Record<string, any>>()
      ,
    artifacts: text("artifacts", { mode: "json" })
      .notNull()
      .$type<Record<string, string>>()
      ,
    messages: text("messages", { mode: "json" }).notNull().$type<string[]>(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => ({
    updated_at_idx: index("contexts_updated_at_idx").on(table.updated_at),
  })
);

// Type exports
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;

// Update Task interface to include plan_type
export interface TaskWithPlanType {
  task_id: string;
  user_input: string;
  constraints: Record<string, any>;
  plan_type: "linear" | "graph";
  created_at: Date;
}

export type TaskState = typeof taskStates.$inferSelect;
export type NewTaskState = typeof taskStates.$inferInsert;

export type Plan = typeof plans.$inferSelect;
export type NewPlan = typeof plans.$inferInsert;

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

export type Checkpoint = typeof checkpoints.$inferSelect;
export type NewCheckpoint = typeof checkpoints.$inferInsert;

export type Context = typeof contexts.$inferSelect;
export type NewContext = typeof contexts.$inferInsert;

/**
 * Graphs table - stores graph-based execution plans.
 */
export const graphs = sqliteTable(
  "graphs",
  {
    task_id: text("task_id").primaryKey(),
    nodes: text("nodes", { mode: "json" })
      .notNull()
      .$type<Record<string, any>>(),
    edges: text("edges", { mode: "json" }).notNull().$type<any[]>(),
    created_at: text("created_at").notNull(),
  },
  (table) => ({
    created_at_idx: index("graphs_created_at_idx").on(table.created_at),
  })
);

// Type exports for graphs
export type Graph = typeof graphs.$inferSelect;
export type NewGraph = typeof graphs.$inferInsert;

/**
 * Planning sessions table - stores plan mode conversations and state.
 */
export const planningSessions = sqliteTable(
  "planning_sessions",
  {
    session_id: text("session_id").primaryKey(),
    task_id: text("task_id").notNull(),
    user_goal: text("user_goal").notNull(),
    conversation_history: text("conversation_history", { mode: "json" })
      .notNull()
      .$type<
        Array<{
          role: "assistant" | "user";
          content: string;
          timestamp: string;
          question?: Question;
          answer?: Answer;
        }>
      >(),
    graph_snapshot: text("graph_snapshot", { mode: "json" })
      .notNull()
      .$type<{
        nodes: Record<string, any>;
        edges: any[];
      }>(),
    variables: text("variables", { mode: "json" })
      .notNull()
      .$type<Record<string, any>>(),
    phase: text("phase")
      .notNull()
      .$type<"planning" | "executing" | "completed">(),
    created_at: text("created_at").notNull(),
    updated_at: text("updated_at").notNull(),
  },
  (table) => ({
    task_id_idx: index("planning_sessions_task_id_idx").on(table.task_id),
    created_at_idx: index("planning_sessions_created_at_idx").on(table.created_at),
  })
);

// Type exports for planning sessions
export type PlanningSession = typeof planningSessions.$inferSelect;
export type NewPlanningSession = typeof planningSessions.$inferInsert;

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
