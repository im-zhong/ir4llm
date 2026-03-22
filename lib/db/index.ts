/**
 * Database connection and client setup.
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync, existsSync } from "fs";
import path from "path";

import * as schema from "./schema";

// Database directory
const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "ir4llm.db");

// Ensure data directory exists
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

// Create database connection
const sqlite = new Database(DB_PATH, {
  // Enable WAL mode for better concurrency
  verbose: process.env.NODE_ENV === "development" ? console.log : undefined,
});

// Enable foreign keys
sqlite.pragma("foreign_keys = ON");

// Create Drizzle client
export const db = drizzle(sqlite, { schema });

// Export the database type for repository use
export type DrizzleDB = typeof db;

/**
 * Close the database connection.
 * Should be called when shutting down the application.
 */
export function closeDatabase(): void {
  sqlite.close();
}

/**
 * Get database file path.
 */
export function getDatabasePath(): string {
  return DB_PATH;
}
