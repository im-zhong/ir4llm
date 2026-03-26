/**
 * Task models for user requests and task management.
 */

import type { Plan } from "./plan";
import type { TaskState, StepState } from "./state";
import type { Event } from "./event";
import type { Checkpoint } from "./state";

export interface Task {
  task_id: string;
  user_input: string;
  constraints: Record<string, any>;
  plan_type: "linear" | "graph";
  created_at: Date;
}

export interface TaskInspection {
  task: Task;
  task_state: TaskState;
  plan?: Plan;
  step_states: Record<string, StepState>;
  events: Event[];
  checkpoints: Checkpoint[];
}
