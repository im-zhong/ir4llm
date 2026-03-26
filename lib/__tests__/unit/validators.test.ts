/**
 * Unit tests for validators.
 */

import { describe, it, expect } from "vitest"
import { PlanValidator } from "../../validators/plan-validator"
import { PlanImpl } from "../../models/plan"
import type { Step } from "../../models/plan"

describe("PlanValidator", () => {
  const validator = new PlanValidator()

  it("should validate a correct plan", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "SEARCH",
        args: { query: "test query" },
        on_success: "step_2",
        on_failure: "step_4",
      },
      {
        id: "step_2",
        op: "READ",
        args: { source_id: "step_1" },
        on_success: "step_3",
        on_failure: "step_4",
      },
      {
        id: "step_3",
        op: "OUTPUT",
        args: {},
      },
      {
        id: "step_4",
        op: "HALT",
        args: { reason: "Failed" },
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it("should reject plan with invalid operation", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "INVALID_OP" as any,
        args: {},
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("invalid op"))).toBe(true)
  })

  it("should reject READ without source_id", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "READ",
        args: {},
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("missing required arg 'source_id'"))).toBe(true)
  })

  it("should reject VERIFY without min_sources", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "VERIFY",
        args: {},
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("missing required arg 'min_sources'"))).toBe(true)
  })

  it("should reject READ with non-existent source", () => {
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
        args: { source_id: "nonexistent" },
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("not a valid SEARCH step ID"))).toBe(true)
  })

  it("should reject plan with last step not being OUTPUT or HALT", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "SEARCH",
        args: { query: "test" },
        on_success: null,
        on_failure: null,
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("Last step must be OUTPUT or HALT"))).toBe(true)
  })

  it("should accept plan with CALL operation", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "CALL",
        args: {
          sub_task_description: "Research AI trends",
          parameters: { topic: "AI" },
        },
        on_success: "step_2",
        on_failure: null,
      },
      {
        id: "step_2",
        op: "OUTPUT",
        args: {},
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it("should reject CALL without sub_task_description", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "CALL",
        args: {
          parameters: {},
        },
        on_success: "step_2",
        on_failure: null,
      },
      {
        id: "step_2",
        op: "OUTPUT",
        args: {},
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("sub_task_description"))).toBe(true)
  })

  it("should reject CALL without parameters", () => {
    const steps: Step[] = [
      {
        id: "step_1",
        op: "CALL",
        args: {
          sub_task_description: "test",
        },
        on_success: "step_2",
        on_failure: null,
      },
      {
        id: "step_2",
        op: "OUTPUT",
        args: {},
      },
    ]

    const plan = new PlanImpl("task-1", steps)
    const result = validator.validate(plan)

    expect(result.is_valid).toBe(false)
    expect(result.errors.some(e => e.includes("parameters"))).toBe(true)
  })
})
