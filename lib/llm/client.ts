/**
 * LLM client wrapper for generating plans and explanations.
 */

import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

import type { Plan } from "../models";
import { PlanImpl } from "../models";
import type { GraphIR } from "../models/graph";
import { GraphIRImpl } from "../models/graph";

// Get current directory (works in both ESM and CommonJS)
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * LLM client for plan generation and result explanation.
 */
export class LLMClient {
  private client: Anthropic;
  private promptsDir: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_AUTH_TOKEN || "";
    const baseUrl = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";

    this.client = new Anthropic({
      apiKey,
      baseURL: baseUrl,
    });

    this.promptsDir = join(__dirname, "prompts");
  }

  /**
   * Generate IR from natural language input.
   */
  async generatePlan(userInput: string, taskId: string): Promise<Plan> {
    const prompt = await this.loadPrompt("planner.txt").then((p) =>
      p.replace("{input}", userInput)
    );

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });

    try {
      // Extract JSON from response
      let content = response.content[0].type === "text" ? response.content[0].text : "";
      // Remove markdown code blocks if present
      content = content.trim();
      if (content.startsWith("```json")) {
        content = content.slice(7);
      }
      if (content.startsWith("```")) {
        content = content.slice(3);
      }
      if (content.endsWith("```")) {
        content = content.slice(0, -3);
      }
      content = content.trim();

      const planData = JSON.parse(content);
      planData.task_id = taskId;

      return new PlanImpl(
        planData.task_id,
        planData.steps.map((s: any) => ({
          id: s.id,
          op: s.op,
          args: s.args,
          on_success: s.on_success,
          on_failure: s.on_failure,
        })),
        new Date()
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to parse LLM output as Plan: ${message}`);
    }
  }

  /**
   * Generate graph-based IR from natural language input.
   */
  async generateGraph(userInput: string, taskId: string): Promise<GraphIR> {
    const prompt = await this.loadPrompt("graph-planner.txt").then((p) =>
      p.replace("{input}", userInput)
    );

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192, // Larger token limit for graphs
      messages: [{ role: "user", content: prompt }],
    });

    try {
      // Extract JSON from response
      let content = response.content[0].type === "text" ? response.content[0].text : "";
      // Remove markdown code blocks if present
      content = content.trim();
      if (content.startsWith("```json")) {
        content = content.slice(7);
      }
      if (content.startsWith("```")) {
        content = content.slice(3);
      }
      if (content.endsWith("```")) {
        content = content.slice(0, -3);
      }
      content = content.trim();

      const graphData = JSON.parse(content);
      graphData.task_id = taskId;

      return new GraphIRImpl(
        graphData.task_id,
        {
          nodes: graphData.graph.nodes,
          edges: graphData.graph.edges,
        },
        new Date()
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to parse LLM output as Graph: ${message}`);
    }
  }

  /**
   * Generate natural language explanation from execution state.
   */
  async explainResult(
    taskId: string,
    state: any,
    status: string
  ): Promise<string> {
    const prompt = await this.loadPrompt("reporter.txt").then((p) =>
      p
        .replace("{task_id}", taskId)
        .replace("{status}", status)
        .replace("{variables}", JSON.stringify(state.variables, null, 2))
        .replace("{artifacts}", JSON.stringify(state.artifacts, null, 2))
        .replace("{messages}", state.messages.join("\n"))
    );

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.content[0];
    return content.type === "text" ? content.text.trim() : "";
  }

  /**
   * Generate text from a prompt (non-streaming).
   */
  async generateText(prompt: string): Promise<string> {
    const response = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      messages: [{ role: "user" as const, content: prompt }],
    });

    const content = response.content[0];
    return content.type === "text" ? content.text.trim() : "";
  }

  /**
   * Stream chat responses from Anthropic API.
   */
  async *chatStream(messages: Array<{ role: "user" | "assistant"; content: string }>): AsyncGenerator<string, void, unknown> {
    const stream = await this.client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      messages: messages as any,
      stream: true,
    });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield event.delta.text;
      }
    }
  }

  /**
   * Load prompt template from file.
   */
  private async loadPrompt(filename: string): Promise<string> {
    const promptPath = join(this.promptsDir, filename);
    return await readFile(promptPath, "utf-8");
  }
}

// Export singleton instance
export const llmClient = new LLMClient();
