/**
 * Event log models for execution tracking.
 */

export type EventType =
  | "TASK_CREATED"
  | "PLAN_COMPILED"
  | "STEP_STARTED"
  | "STEP_COMPLETED"
  | "STEP_FAILED"
  | "CHECKPOINT_CREATED"
  | "TASK_PAUSED"
  | "TASK_RESUMED"
  | "TASK_COMPLETED";

export interface Event {
  event_id: string;
  task_id: string;
  step_id?: string | null;
  type: EventType;
  payload: Record<string, any>;
  timestamp: Date;
}

export class EventImpl implements Event {
  constructor(
    public event_id: string,
    public task_id: string,
    public type: EventType,
    public payload: Record<string, any> = {},
    public step_id: string | null = null,
    public timestamp: Date = new Date()
  ) {
    // Constructor parameter properties are automatically assigned
  }

  toJSON(): Record<string, any> {
    return {
      event_id: this.event_id,
      task_id: this.task_id,
      step_id: this.step_id,
      type: this.type,
      payload: this.payload,
      timestamp: this.timestamp.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): EventImpl {
    return new EventImpl(
      data.event_id,
      data.task_id,
      data.type,
      data.payload,
      data.step_id,
      new Date(data.timestamp)
    );
  }
}
