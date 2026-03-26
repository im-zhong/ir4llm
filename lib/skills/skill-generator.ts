/**
 * Skill generator for auto-creating skills via LLM.
 */

import Anthropic from "@anthropic-ai/sdk";
import type {
  Skill,
  SkillMetadata,
  SkillValidationResult,
} from "../schemas/skill-schema";
import {
  validateSkillName,
  validateSkillDescription,
} from "./skill-parser";

/**
 * Configuration for skill generator.
 */
export interface SkillGeneratorConfig {
  /**
   * Anthropic API key.
   */
  apiKey: string;

  /**
   * Anthropic API base URL.
   */
  baseUrl?: string;

  /**
   * Model to use for skill generation.
   */
  model?: string;
}

/**
 * Result from skill generation.
 */
export interface SkillGenerationResult {
  /**
   * Whether generation was successful.
   */
  success: boolean;

  /**
   * Generated skill (if successful).
   */
  skill?: Skill;

  /**
   * Error message (if unsuccessful).
   */
  error?: string;

  /**
   * Generation time in milliseconds.
   */
  generationTime: number;
}

/**
 * Skill generator for creating skills via LLM.
 */
export class SkillGenerator {
  private client: Anthropic;
  private model: string;

  constructor(config: SkillGeneratorConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseUrl || "https://api.anthropic.com",
    });
    this.model = config.model || "claude-sonnet-4-6";
  }

  /**
   * Generate a skill from name and description.
   *
   * @param name - Skill name
   * @param description - Brief description of what the skill should do
   * @returns Promise resolving to generation result
   */
  async generateSkill(
    name: string,
    description: string
  ): Promise<SkillGenerationResult> {
    const startTime = Date.now();

    try {
      // Validate inputs
      const nameValidation = validateSkillName(name);
      if (!nameValidation.isValid) {
        return {
          success: false,
          error: `Invalid skill name: ${nameValidation.errors.join(", ")}`,
          generationTime: Date.now() - startTime,
        };
      }

      const descValidation = validateSkillDescription(description);
      if (!descValidation.isValid) {
        return {
          success: false,
          error: `Invalid skill description: ${descValidation.errors.join(", ")}`,
          generationTime: Date.now() - startTime,
        };
      }

      // Generate skill content via LLM
      const prompt = this.buildGenerationPrompt(name, description);

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 8192,
        messages: [{ role: "user", content: prompt }],
      });

      // Extract generated content
      let content =
        response.content[0].type === "text" ? response.content[0].text : "";

      // Clean up markdown code blocks if present
      content = content.trim();
      if (content.startsWith("```")) {
        const endBlock = content.indexOf("```", 3);
        if (endBlock !== -1) {
          content = content.substring(endBlock + 3).trim();
        }
      }

      // Split frontmatter from body
      const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);

      if (!frontmatterMatch) {
        // If no frontmatter, generate it
        content = `---
name: ${name}
description: ${description}
---

${content}`;
      }

      // Return generated skill
      return {
        success: true,
        skill: {
          metadata: {
            name,
            description,
          },
          content: content,
          path: "", // Will be set when saving
          loadedAt: new Date(),
        },
        generationTime: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to generate skill: ${error instanceof Error ? error.message : String(error)}`,
        generationTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Build prompt for skill generation.
   */
  private buildGenerationPrompt(name: string, description: string): string {
    return `You are an expert at creating reusable AI skills following Anthropic's skill protocol.

Create a skill called "${name}" with the following description:
"${description}"

Your skill must follow this exact format:

---
name: ${name}
description: ${description}
---

[Your skill instructions go here]

Guidelines for creating the skill:

1. **Purpose**: Start with a clear statement of what this skill does
2. **When to Use**: Describe when this skill should be invoked
3. **Instructions**: Provide step-by-step instructions for the AI to follow
4. **Examples**: Include 2-3 examples of how the skill should be used with expected outputs
5. **Best Practices**: Add tips for getting the best results from this skill
6. **Edge Cases**: Describe how to handle common edge cases

The skill should be:
- Clear and unambiguous
- Actionable with specific steps
- Include examples with expected inputs/outputs
- Handle common edge cases
- Be concise but comprehensive

Focus on the skill's core functionality. Include relevant examples that demonstrate the skill's capabilities.

Generate ONLY the skill content in the format shown above. Do not include any explanations or meta-commentary outside the skill itself.`;
  }
}

/**
 * Create skill generator instance using default configuration.
 */
export function createSkillGenerator(): SkillGenerator {
  const apiKey = process.env.ANTHROPIC_AUTH_TOKEN || "";
  const baseUrl = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";

  return new SkillGenerator({
    apiKey,
    baseUrl,
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
  });
}

// Export singleton instance
export const skillGenerator = createSkillGenerator();
