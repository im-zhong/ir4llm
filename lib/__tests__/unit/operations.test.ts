/**
 * Unit tests for operations.
 */

import { describe, it, expect, beforeEach, vi } from "vitest"
import { opSearch, opRead, opVerify, opSummarize, opOutput, opHalt, opChat, opCall } from "../../operations"

// Mock the LLM client for CHAT operation tests
vi.mock("../../llm/client", () => ({
  llmClient: {
    generateText: vi.fn().mockResolvedValue("Test response from LLM"),
  },
}))

describe("opSearch", () => {
  it("should execute SEARCH operation", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    const result = await opSearch(context, { query: "test query" })

    expect(result).toHaveProperty("query", "test query")
    expect(result).toHaveProperty("results")
    expect(Array.isArray(result.results)).toBe(true)
  })

  it("should throw error without query", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opSearch(context, {})).rejects.toThrow("SEARCH operation requires 'query' argument")
  })
})

describe("opRead", () => {
  it("should execute READ operation", async () => {
    const context = {
      variables: {
        search_step_1: {
          query: "test",
          results: [{ id: "1", title: "Test" }],
        },
      },
      artifacts: {},
      messages: [],
    }

    const result = await opRead(context, { source_id: "step_1" })

    expect(result).toHaveProperty("source_id", "step_1")
    expect(result).toHaveProperty("content")
  })

  it("should throw error without source_id", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opRead(context, {})).rejects.toThrow("READ operation requires 'source_id' argument")
  })

  it("should throw error for non-existent source", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opRead(context, { source_id: "nonexistent" })).rejects.toThrow("not found in search results")
  })
})

describe("opVerify", () => {
  it("should pass verification with enough sources", async () => {
    const context = {
      variables: {
        read_step_1: { content: "Test 1" },
        read_step_2: { content: "Test 2" },
      },
      artifacts: {},
      messages: [],
    }

    const result = await opVerify(context, { min_sources: 2 })

    expect(result).toBe(true)
  })

  it("should fail verification with insufficient sources", async () => {
    const context = {
      variables: {
        read_step_1: { content: "Test 1" },
      },
      artifacts: {},
      messages: [],
    }

    const result = await opVerify(context, { min_sources: 2 })

    expect(result).toBe(false)
  })

  it("should throw error without min_sources", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opVerify(context, {})).rejects.toThrow("VERIFY operation requires 'min_sources' argument")
  })
})

describe("opSummarize", () => {
  it("should execute SUMMARIZE operation", async () => {
    const context = {
      variables: {
        read_step_1: { content: "This is the first document content." },
        read_step_2: { content: "This is the second document content." },
      },
      artifacts: {},
      messages: [],
    }

    const result = await opSummarize(context, { style: "concise" })

    expect(typeof result).toBe("string")
    expect(result).toContain("Summary")
    expect(result).toContain("2 documents")
  })

  it("should throw error without read documents", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opSummarize(context, {})).rejects.toThrow("requires at least one READ operation")
  })
})

describe("opOutput", () => {
  it("should execute OUTPUT operation", async () => {
    const context = {
      variables: {
        summary: "This is the summary",
      },
      artifacts: {},
      messages: [],
    }

    const result = await opOutput(context, {})

    expect(result).toHaveProperty("summary", "This is the summary")
    expect(result).toHaveProperty("status", "completed")
  })

  it("should throw error without summary", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opOutput(context, {})).rejects.toThrow("requires 'summary' variable")
  })
})

describe("opHalt", () => {
  it("should execute HALT operation", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    const result = await opHalt(context, { reason: "Test reason" })

    expect(result).toHaveProperty("status", "halted")
    expect(result).toHaveProperty("reason", "Test reason")
  })

  it("should throw error without reason", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opHalt(context, {})).rejects.toThrow("HALT operation requires 'reason' argument")
  })
})

describe("opChat", () => {
  it("should execute CHAT operation with valid prompt", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    const result = await opChat(context, { prompt: "Test prompt" })

    expect(typeof result).toBe("string")
    expect(result).toBe("Test response from LLM")
  })

  it("should throw error without prompt", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opChat(context, {})).rejects.toThrow("CHAT operation requires 'prompt' argument")
  })

  it("should throw error with non-string prompt", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opChat(context, { prompt: 123 })).rejects.toThrow("CHAT operation requires 'prompt' argument")
  })
})

describe("opCall", () => {
  it("should throw error without sub_task_description", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opCall(context, { parameters: {} })).rejects.toThrow("sub_task_description")
  })

  it("should throw error without parameters", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(opCall(context, { sub_task_description: "test" })).rejects.toThrow("parameters")
  })

  it("should throw error with invalid on_failure_action", async () => {
    const context = {
      variables: {},
      artifacts: {},
      messages: [],
    }

    await expect(
      opCall(context, {
        sub_task_description: "test",
        parameters: {},
        on_failure_action: "invalid" as any,
      })
    ).rejects.toThrow("on_failure_action")
  })
})
