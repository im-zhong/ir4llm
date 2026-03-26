/**
 * Security configuration for tool execution.
 */

export interface ToolSecurityConfiguration {
  execution_timeout_ms: number;
  max_memory_mb: number;
  enabled_tool_types: string[];
  allow_dangerous_commands: boolean;
}

export const defaultToolSecurityConfig: ToolSecurityConfiguration = {
  execution_timeout_ms: 30000,  // 30 seconds
  max_memory_mb: 100,
  enabled_tool_types: ["cli", "code", "api", "file_ops"],
  allow_dangerous_commands: false,
};

/**
 * Security configuration for skill execution.
 */
export interface SkillSecurityConfiguration {
  /**
   * Whether to enable skill auto-creation.
   */
  enable_auto_creation: boolean;

  /**
   * Maximum skill name length in characters.
   */
  max_skill_name_length: number;

  /**
   * Maximum skill description length in characters.
   */
  max_skill_description_length: number;

  /**
   * Maximum skill file size in bytes.
   */
  max_skill_size_bytes: number;

  /**
   * Allowed skill paths (comma-separated list).
   * If empty, all paths are allowed.
   */
  allowed_skill_paths: string[];

  /**
   * Whether to enable skill content sanitization.
   */
  enable_content_sanitization: boolean;

  /**
   * Whether to block dangerous skill content.
   */
  block_dangerous_content: boolean;
}

export const defaultSkillSecurityConfig: SkillSecurityConfiguration = {
  enable_auto_creation: process.env.SKILLS_ENABLE_AUTO_CREATION !== "false",
  max_skill_name_length: 64,
  max_skill_description_length: 200,
  max_skill_size_bytes: parseInt(
    process.env.SKILLS_MAX_SIZE_BYTES || "10485760",
    10
  ), // 10MB
  allowed_skill_paths: process.env.SKILLS_ALLOWED_PATHS
    ? process.env.SKILLS_ALLOWED_PATHS.split(",").map((p) => p.trim())
    : ["./skills/"],
  enable_content_sanitization:
    process.env.SKILLS_ENABLE_CONTENT_SANITIZATION !== "false",
  block_dangerous_content:
    process.env.SKILLS_BLOCK_DANGEROUS_CONTENT !== "false",
};
