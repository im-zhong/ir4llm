/**
 * Migration: Add planning_sessions table
 *
 * This migration adds the planning_sessions table to track plan mode
 * conversations and graph state.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync, existsSync } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "ir4llm.db");

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

const sqlite = new Database(DB_PATH);

export async function up(): Promise<void> {
  // Create planning_sessions table
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS planning_sessions (
      session_id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      user_goal TEXT NOT NULL,
      conversation_history TEXT NOT NULL,
      graph_snapshot TEXT NOT NULL,
      variables TEXT NOT NULL,
      phase TEXT NOT NULL CHECK(phase IN ('planning', 'executing', 'completed')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // Create indexes
  sqlite.exec(`
    CREATE INDEX IF NOT EXISTS planning_sessions_task_id_idx ON planning_sessions(task_id);
    CREATE INDEX IF NOT EXISTS planning_sessions_created_at_idx ON planning_sessions(created_at);
  `);

  console.log("Migration 001_add_planning_sessions: UP completed");
}

export async function down(): Promise<void> {
  // Drop planning_sessions table
  sqlite.exec(`
    DROP INDEX IF EXISTS planning_sessions_task_id_idx;
    DROP INDEX IF EXISTS planning_sessions_created_at_idx;
    DROP TABLE IF EXISTS planning_sessions;
  `);

  console.log("Migration 001_add_planning_sessions: DOWN completed");
}

// Run migration if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const command = process.argv[2];
  if (command === "up") {
    up().then(() => {
      sqlite.close();
      process.exit(0);
    }).catch((err) => {
      console.error(err);
      sqlite.close();
      process.exit(1);
    });
  } else if (command === "down") {
    down().then(() => {
      sqlite.close();
      process.exit(0);
    }).catch((err) => {
      console.error(err);
      sqlite.close();
      process.exit(1);
    });
  } else {
    console.log("Usage: node migration.js [up|down]");
    sqlite.close();
    process.exit(1);
  }
}
