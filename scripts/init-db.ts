/**
 * Initialize database with all required tables
 * Usage: npx tsx scripts/init-db.ts
 */

import Database from "better-sqlite3";
import { mkdirSync, existsSync } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "ir4llm.db");

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma("foreign_keys = ON");

console.log("Initializing database...");

// Create all tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    task_id TEXT PRIMARY KEY,
    user_input TEXT NOT NULL,
    constraints TEXT NOT NULL,
    plan_type TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS task_states (
    task_id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    current_step TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS plans (
    task_id TEXT PRIMARY KEY,
    steps TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS events (
    event_id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    step_id TEXT,
    type TEXT NOT NULL,
    payload TEXT NOT NULL,
    timestamp TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS checkpoints (
    checkpoint_id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    step_id TEXT NOT NULL,
    context_snapshot TEXT NOT NULL,
    step_states TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS contexts (
    task_id TEXT PRIMARY KEY,
    variables TEXT NOT NULL,
    artifacts TEXT NOT NULL,
    messages TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS graphs (
    task_id TEXT PRIMARY KEY,
    nodes TEXT NOT NULL,
    edges TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

sqlite.exec(`
  CREATE TABLE IF NOT EXISTS planning_sessions (
    session_id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    user_goal TEXT NOT NULL,
    conversation_history TEXT NOT NULL,
    graph_snapshot TEXT NOT NULL,
    variables TEXT NOT NULL,
    phase TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

// Create indexes
sqlite.exec(`
  CREATE INDEX IF NOT EXISTS tasks_created_at_idx ON tasks(created_at);
  CREATE INDEX IF NOT EXISTS events_task_id_idx ON events(task_id);
  CREATE INDEX IF NOT EXISTS events_timestamp_idx ON events(timestamp);
  CREATE INDEX IF NOT EXISTS checkpoints_task_id_idx ON checkpoints(task_id);
  CREATE INDEX IF NOT EXISTS contexts_updated_at_idx ON contexts(updated_at);
  CREATE INDEX IF NOT EXISTS graphs_created_at_idx ON graphs(created_at);
  CREATE INDEX IF NOT EXISTS planning_sessions_task_id_idx ON planning_sessions(task_id);
  CREATE INDEX IF NOT EXISTS planning_sessions_created_at_idx ON planning_sessions(created_at);
`);

sqlite.close();

console.log("Database initialized successfully!");
console.log(`Database location: ${DB_PATH}`);
