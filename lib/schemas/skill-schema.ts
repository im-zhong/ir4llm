/**
 * Schema definitions for IR4LLM skills.
 */

/**
 * Metadata required for all skills (YAML frontmatter in Skill.md).
 */
export interface SkillMetadata {
  /**
   * Unique skill identifier.
   * Rules: lowercase, hyphens only, max 64 characters.
   * Example: "data-analysis", "code-review", "test-generator"
   */
  name: string;

  /**
   * Brief description of what the skill does.
   * Max 200 characters.
   * Example: "Analyze structured data and generate insights"
   */
  description: string;

  /**
   * Optional list of other skills this skill depends on.
   */
  dependencies?: string[];

  /**
   * Optional version string for the skill.
   */
  version?: string;

  /**
   * Optional author/maintainer information.
   */
  author?: string;
}

/**
 * Complete skill structure including metadata and content.
 */
export interface Skill {
  /**
   * Metadata extracted from YAML frontmatter.
   */
  metadata: SkillMetadata;

  /**
   * Main content/instructions from Skill.md body.
   */
  content: string;

  /**
   * Optional additional files in the skill directory.
   * Examples: REFERENCE.md, examples.js, config.json, etc.
   */
  additionalFiles?: Record<string, string>;

  /**
   * Full path to the skill directory on filesystem.
   */
  path: string;

  /**
   * Timestamp when skill was loaded.
   */
  loadedAt: Date;
}

/**
 * Result of skill parsing/validation operations.
 */
export interface SkillValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Configuration for skill loader behavior.
 */
export interface SkillLoaderConfig {
  /**
   * Directory path containing skill directories.
   */
  skillsPath: string;

  /**
   * Whether to watch for filesystem changes and reload skills.
   */
  watchForChanges: boolean;

  /**
   * Maximum size of a skill file in bytes.
   */
  maxSkillSizeBytes: number;

  /**
   * Whether to cache loaded skills in memory.
   */
  enableCache: boolean;

  /**
   * Cache TTL in milliseconds (if caching enabled).
   */
  cacheTTL?: number;
}
