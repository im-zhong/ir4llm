/**
 * IR Plan models for structured execution plans.
 */

export type OperationType = "SEARCH" | "READ" | "VERIFY" | "SUMMARIZE" | "OUTPUT" | "HALT" | "CHAT" | "SKILL" | "TOOL" | "CALL";

export interface Step {
  id: string;
  op: OperationType;
  args: Record<string, any>;
  on_success?: string | null;
  on_failure?: string | null;
}

export interface Plan {
  task_id: string;
  steps: Step[];
  created_at: Date;

  get_step(step_id: string): Step | null;
  get_first_step(): Step | null;
}

export class PlanImpl implements Plan {
  constructor(
    public task_id: string,
    public steps: Step[],
    public created_at: Date = new Date()
  ) {
    // Constructor parameter properties are automatically assigned
  }

  get_step(step_id: string): Step | null {
    for (const step of this.steps) {
      if (step.id === step_id) {
        return step;
      }
    }
    return null;
  }

  get_first_step(): Step | null {
    return this.steps[0] ?? null;
  }

  toJSON(): Record<string, any> {
    return {
      task_id: this.task_id,
      steps: this.steps,
      created_at: this.created_at.toISOString(),
    };
  }

  static fromJSON(data: Record<string, any>): PlanImpl {
    return new PlanImpl(
      data.task_id,
      data.steps.map((s: any) => ({
        id: s.id,
        op: s.op,
        args: s.args,
        on_success: s.on_success,
        on_failure: s.on_failure,
      })),
      new Date(data.created_at)
    );
  }
}
