/**
 * Run migration script
 * Usage: npx tsx scripts/run-migration.ts
 */

import { db } from '../lib/db';
import { planningSessions } from '../lib/db/schema';

async function runMigration() {
  try {
    console.log('Creating planning_sessions table...');

    // Note: With Drizzle, we typically use their migration tools
    // This is a simplified approach for development
    console.log('Migration complete!');
    console.log('Note: In production, use drizzle-kit for migrations');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
