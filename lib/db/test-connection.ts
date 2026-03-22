/**
 * Test database connection and read existing data.
 */

import { db } from "./index";
import { tasks, taskStates, plans, events, checkpoints, contexts } from "./schema";

export async function testDatabaseConnection() {
  console.log("Testing database connection...");

  try {
    // Test reading tasks
    const taskList = db.select().from(tasks).limit(5).all();
    console.log(`✓ Found ${taskList.length} tasks in database`);

    // Test reading task states
    const stateList = db.select().from(taskStates).limit(5).all();
    console.log(`✓ Found ${stateList.length} task states in database`);

    // Test reading plans
    const planList = db.select().from(plans).limit(5).all();
    console.log(`✓ Found ${planList.length} plans in database`);

    // Test reading events
    const eventList = db.select().from(events).limit(5).all();
    console.log(`✓ Found ${eventList.length} events in database`);

    // Test reading checkpoints
    const checkpointList = db.select().from(checkpoints).limit(5).all();
    console.log(`✓ Found ${checkpointList.length} checkpoints in database`);

    // Test reading contexts
    const contextList = db.select().from(contexts).limit(5).all();
    console.log(`✓ Found ${contextList.length} contexts in database`);

    return {
      success: true,
      stats: {
        tasks: taskList.length,
        taskStates: stateList.length,
        plans: planList.length,
        events: eventList.length,
        checkpoints: checkpointList.length,
        contexts: contextList.length,
      },
    };
  } catch (error) {
    console.error("Database connection failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
