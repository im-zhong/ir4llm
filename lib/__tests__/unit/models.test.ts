/**
 * Unit tests for models.
 */

import { describe, it, expect } from "vitest"
import { PlanImpl } from "../../models/plan"
import { TaskStateImpl, StepStateImpl, CheckpointImpl } from "../../models/state"
import { EventImpl } from "../../models/event"
import type { Step } from "../../models/plan"

describe("PlanImpl", () => {
  it("should create a plan with steps", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "SEARCH",
        args: { query: "test" },
        on_success: "step_2",
        on_failure: null,
      },
      {
        id: "step_2",
        op: "READ",
        args: { source_id: "step_1" },
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps, new Date())

    expect(plan.task_id).toBe("task-1")
    expect(plan.steps).toHaveLength(2)
    expect(plan.get_first_step()?.id).toBe("step_1")
    expect(plan.get_step("step_1")?.id).toBe("step_1")
    expect(plan.get_step("step_2")?.id).toBe("step_2")
    expect(plan.get_step("nonexistent")).toBeNull()
  })

  it("should serialize to JSON", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "SEARCH",
        args: { query: "test" },
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps, new Date("2024-01-01"))
    const json = plan.toJSON()

    expect(json.task_id).toBe("task-1")
    expect(json.steps).toHaveLength(1)
    expect(json.created_at).toBe(new Date("2024-01-01").toISOString())
  })

  it("should deserialize from JSON", () => {
    const data = {
      task_id: "task-1",
      steps: [
        {
          id: "step_1",
          op: "SEARCH",
          args: { query: "test" },
          on_success: null,
          on_failure: null,
        },
      ],
      created_at: new Date("2024-01-01").toISOString(),
    }

    const plan = PlanImpl.fromJSON(data)

    expect(plan.task_id).toBe("task-1")
    expect(plan.steps).toHaveLength(1)
    expect(plan.steps[0].id).toBe("step_1")
  })
})

describe("TaskStateImpl", () => {
  it("should create a task state with default values", () => {
    const state = new TaskStateImpl("task-1")

    expect(state.task_id).toBe("task-1")
    expect(state.status).toBe("pending")
    expect(state.current_step).toBeNull()
    expect(state.is_active()).toBe(true)
  })

  it("should correctly determine active status", () => {
    const pendingState = new TaskStateImpl("task-1", "pending")
    const runningState = new TaskStateImpl("task-1", "running")
    const pausedState = new TaskStateImpl("task-1", "paused")
    const failedState = new TaskStateImpl("task-1", "failed")
    const completedState = new TaskStateImpl("task-1", "completed")

    expect(pendingState.is_active()).toBe(true)
    expect(runningState.is_active()).toBe(true)
    expect(pausedState.is_active()).toBe(false)
    expect(failedState.is_active()).toBe(false)
    expect(completedState.is_active()).toBe(false)
  })
})

describe("StepStateImpl", () => {
  it("should create a step state with default values", () => {
    const state = new StepStateImpl("step-1")

    expect(state.step_id).toBe("step-1")
    expect(state.status).toBe("pending")
    expect(state.attempt).toBe(0)
    expect(state.started_at).toBeNull()
    expect(state.ended_at).toBeNull()
  })
})

describe("EventImpl", () => {
  it("should create an event", () => {
    const event = new EventImpl(
      "event-1",
      "task-1",
      "STEP_STARTED",
      { op: "SEARCH" },
      "step-1",
      new Date("2024-01-01")
    )

    expect(event.event_id).toBe("event-1")
    expect(event.task_id).toBe("task-1")
    expect(event.type).toBe("STEP_STARTED")
    expect(event.step_id).toBe("step-1")
    expect(event.payload).toEqual({ op: "SEARCH" })
  })
})

describe("CheckpointImpl", () => {
  it("should create a checkpoint", () => {
    const checkpoint = new CheckpointImpl(
      "cp-1",
      "task-1",
      "step-1",
      { variables: {}, artifacts: {}, messages: [] },
      { "step-1": { status: "success" } },
      new Date("2024-01-01")
    )

    expect(checkpoint.checkpoint_id).toBe("cp-1")
    expect(checkpoint.task_id).toBe("task-1")
    expect(checkpoint.step_id).toBe("step-1")
  })
})
