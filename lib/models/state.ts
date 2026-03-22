/**
 * Execution state models for managing runtime state.
 */

export type TaskStatus = "pending" | "running" | "paused" | "failed" | "completed";
export type StepStatus = "pending" | "running" | "success" | "failed" | "skipped";

export interface ExecutionContext {
  variables: Record<string, any>;
  artifacts: Record<string, string>;
  messages: string[];
}

export interface TaskState {
  task_id: string;
  status: TaskStatus;
  current_step?: string | null;
  created_at: Date;
  updated_at: Date;

  is_active(): boolean;
}

export class TaskStateImpl implements TaskState {
  constructor(
    public task_id: string,
    public status: TaskStatus = "pending",
    public current_step: string | null = null,
    public created_at: Date = new Date(),
    public updated_at: Date = new Date()
  ) {
    // Constructor parameter properties are automatically assigned
  }

  is_active(): boolean {
    return this.status === "pending" || this.status === "running";
  }

  toJSON(): Record<string, any> {
    return {
      task_id: this.task_id,
      status: this.status,
      current_step: this.current_step,
      created_at: this.created_at.toISOString(),
      updated_at: this.updated_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): TaskStateImpl {
    return new TaskStateImpl(
      data.task_id,
      data.status,
      data.current_step,
      new Date(data.created_at),
      new Date(data.updated_at)
    );
  }
}

export interface StepState {
  step_id: string;
  status: StepStatus;
  attempt: number;
  started_at?: Date | null;
  ended_at?: Date | null;
  error?: string | null;
  input_data: Record<string, any>;
  output_data: Record<string, any>;
}

export class StepStateImpl implements StepState {
  constructor(
    public step_id: string,
    public status: StepStatus = "pending",
    public attempt: number = 0,
    public started_at: Date | null = null,
    public ended_at: Date | null = null,
    public error: string | null = null,
    public input_data: Record<string, any> = {},
    public output_data: Record<string, any> = {}
  ) {
    // Constructor parameter properties are automatically assigned
  }

  toJSON(): Record<string, any> {
    return {
      step_id: this.step_id,
      status: this.status,
      attempt: this.attempt,
      started_at: this.started_at?.toISOString(),
      ended_at: this.ended_at?.toISOString(),
      error: this.error,
      input_data: this.input_data,
      output_data: this.output_data,
    };
  }

  static fromJSON(data: Record<string, any>): StepStateImpl {
    return new StepStateImpl(
      data.step_id,
      data.status,
      data.attempt,
      data.started_at ? new Date(data.started_at) : null,
      data.ended_at ? new Date(data.ended_at) : null,
      data.error,
      data.input_data,
      data.output_data
    );
  }
}

export interface Checkpoint {
  checkpoint_id: string;
  task_id: string;
  step_id: string;
  context_snapshot: Record<string, any>;
  step_states: Record<string, Record<string, any>>;
  created_at: Date;
}

export class CheckpointImpl implements Checkpoint {
  constructor(
    public checkpoint_id: string,
    public task_id: string,
    public step_id: string,
    public context_snapshot: Record<string, any>,
    public step_states: Record<string, Record<string, any>>,
    public created_at: Date = new Date()
  ) {
    // Constructor parameter properties are automatically assigned
  }

  toJSON(): Record<string, any> {
    return {
      checkpoint_id: this.checkpoint_id,
      task_id: this.task_id,
      step_id: this.step_id,
      context_snapshot: this.context_snapshot,
      step_states: this.step_states,
      created_at: this.created_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): CheckpointImpl {
    return new CheckpointImpl(
      data.checkpoint_id,
      data.task_id,
      data.step_id,
      data.context_snapshot,
      data.step_states,
      new Date(data.created_at)
    );
  }
}
