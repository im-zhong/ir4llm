/**
 * Event repository for event log persistence.
 */

import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { events } from "../db/schema";
import type { Event as EventModel } from "../db/schema";
import type { DrizzleDB } from "../db";

import type { Event } from "../models";

/**
 * Convert database Event model to domain model.
 */
function eventToDomain(event: EventModel): Event {
  return {
    event_id: event.event_id,
    task_id: event.task_id,
    step_id: event.step_id,
    type: event.type,
    payload: event.payload,
    timestamp: new Date(event.timestamp),
  };
}

/**
 * Convert domain Event to database model.
 */
function eventToDatabase(event: Event): EventModel {
  return {
    event_id: event.event_id,
    task_id: event.task_id,
    step_id: event.step_id ?? null,
    type: event.type,
    payload: event.payload,
    timestamp: event.timestamp.toISOString(),
  };
}

/**
 * Repository for event-related operations.
 */
export class EventRepository {
  constructor(private readonly db: DrizzleDB) {}

  /**
   * Create a new event.
   */
  createEvent(event: Event): Event {
    const dbEvent = eventToDatabase(event);
    this.db.insert(events).values(dbEvent).run();
    return event;
  }

  /**
   * Get events for a task.
   */
  getEvents(taskId: string, limit: number = 100): Event[] {
    const results = this.db
      .select()
      .from(events)
      .where(eq(events.task_id, taskId))
      .orderBy(desc(events.timestamp))
      .limit(limit)
      .all();
    return results.map(eventToDomain);
  }

  /**
   * Get events for a task with offset.
   */
  getEventsPaginated(taskId: string, offset: number = 0, limit: number = 100): Event[] {
    const results = this.db
      .select()
      .from(events)
      .where(eq(events.task_id, taskId))
      .orderBy(desc(events.timestamp))
      .limit(limit)
      .offset(offset)
      .all();
    return results.map(eventToDomain);
  }

  /**
   * Get event by ID.
   */
  getEvent(eventId: string): Event | null {
    const result = this.db.select().from(events).where(eq(events.event_id, eventId)).get();
    return result ? eventToDomain(result) : null;
  }
}

// Export singleton instance
export const eventRepository = new EventRepository(db);
