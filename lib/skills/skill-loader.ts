/**
 * Skill loader for loading skills from filesystem.
 */

import { readdir, readFile, stat } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import type {
  Skill,
  SkillLoaderConfig,
} from "../schemas/skill-schema";
import { parseSkillFile } from "./skill-parser";

/**
 * Cache entry for loaded skills.
 */
interface SkillCacheEntry {
  skill: Skill;
  loadedAt: Date;
  ttl?: number;
}

/**
 * Default configuration for skill loader.
 */
const DEFAULT_CONFIG: SkillLoaderConfig = {
  skillsPath: process.env.SKILLS_PATH || "./skills/",
  watchForChanges: false,
  maxSkillSizeBytes: 10 * 1024 * 1024, // 10MB
  enableCache: true,
  cacheTTL: 5 * 60 * 1000, // 5 minutes
};

/**
 * Skill loader for loading and caching skills from filesystem.
 */
export class SkillLoader {
  private config: SkillLoaderConfig;
  private cache: Map<string, SkillCacheEntry>;
  private watchers: Set<() => void>;

  constructor(config?: Partial<SkillLoaderConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.cache = new Map();
    this.watchers = new Set();
  }

  /**
   * Get current configuration.
   */
  getConfig(): SkillLoaderConfig {
    return { ...this.config };
  }

  /**
   * Update configuration.
   */
  updateConfig(config: Partial<SkillLoaderConfig>): void {
    this.config = { ...this.config, ...config };
    // Clear cache if caching is disabled
    if (!this.config.enableCache) {
      this.cache.clear();
    }
  }

  /**
   * Load a specific skill by name.
   *
   * @param skillName - Name of the skill to load
   * @returns Promise resolving to the skill or null if not found
   */
  async loadSkill(skillName: string): Promise<Skill | null> {
    // Check cache first
    if (this.config.enableCache) {
      const cached = this.cache.get(skillName);
      if (cached) {
        // Check if cache is still valid
        if (cached.ttl && Date.now() - cached.loadedAt.getTime() > cached.ttl) {
          this.cache.delete(skillName);
        } else {
          return cached.skill;
        }
      }
    }

    // Load from filesystem
    const skillPath = join(this.config.skillsPath, skillName);
    const skillFilePath = join(skillPath, "Skill.md");

    // Check if skill directory exists
    if (!existsSync(skillPath)) {
      return null;
    }

    // Check if Skill.md exists
    if (!existsSync(skillFilePath)) {
      return null;
    }

    try {
      // Check file size
      const fileStats = await stat(skillFilePath);
      if (fileStats.size > this.config.maxSkillSizeBytes) {
        throw new Error(
          `Skill file size (${fileStats.size} bytes) exceeds maximum allowed size (${this.config.maxSkillSizeBytes} bytes)`
        );
      }

      // Read and parse skill file
      const content = await readFile(skillFilePath, "utf-8");
      const skill = await parseSkillFile(content, skillPath);

      // Load additional files if present
      const additionalFiles: Record<string, string> = {};
      const files = await readdir(skillPath);

      for (const file of files) {
        if (file !== "Skill.md" && !file.startsWith(".")) {
          const filePath = join(skillPath, file);
          try {
            const fileContent = await readFile(filePath, "utf-8");
            additionalFiles[file] = fileContent;
          } catch (error) {
            // Skip files that can't be read (e.g., binary files)
            console.warn(`Warning: Could not read file ${file}: ${error}`);
          }
        }
      }

      // Add additional files to skill
      if (Object.keys(additionalFiles).length > 0) {
        skill.additionalFiles = additionalFiles;
      }

      // Cache the skill
      if (this.config.enableCache) {
        this.cache.set(skillName, {
          skill,
          loadedAt: new Date(),
          ttl: this.config.cacheTTL,
        });
      }

      return skill;
    } catch (error) {
      throw new Error(
        `Failed to load skill '${skillName}': ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Load all skills from the skills directory.
   *
   * @returns Promise resolving to a record of skill names to skills
   */
  async loadAllSkills(): Promise<Record<string, Skill>> {
    const skills: Record<string, Skill> = {};

    // Check if skills directory exists
    if (!existsSync(this.config.skillsPath)) {
      return skills;
    }

    try {
      // Read all directories in skills path
      const entries = await readdir(this.config.skillsPath, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          try {
            const skill = await this.loadSkill(entry.name);
            if (skill) {
              skills[entry.name] = skill;
            }
          } catch (error) {
            console.warn(`Warning: Could not load skill '${entry.name}': ${error}`);
          }
        }
      }
    } catch (error) {
      console.error(`Error reading skills directory: ${error}`);
    }

    return skills;
  }

  /**
   * Reload a specific skill (bypass cache).
   *
   * @param skillName - Name of the skill to reload
   * @returns Promise resolving to the reloaded skill or null if not found
   */
  async reloadSkill(skillName: string): Promise<Skill | null> {
    // Remove from cache
    this.cache.delete(skillName);

    // Load fresh from filesystem
    return await this.loadSkill(skillName);
  }

  /**
   * Reload all skills (clear cache and reload).
   *
   * @returns Promise resolving to a record of all reloaded skills
   */
  async reloadAllSkills(): Promise<Record<string, Skill>> {
    // Clear cache
    this.cache.clear();

    // Reload all skills
    return await this.loadAllSkills();
  }

  /**
   * Clear the skill cache.
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Check if a skill exists in the skills directory.
   *
   * @param skillName - Name of the skill to check
   * @returns True if skill exists, false otherwise
   */
  async skillExists(skillName: string): Promise<boolean> {
    const skillPath = join(this.config.skillsPath, skillName);
    return existsSync(skillPath);
  }

  /**
   * Get cache statistics.
   */
  getCacheStats(): { size: number; entries: string[] } {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys()),
    };
  }

  /**
   * Register a callback for skill changes (if watchForChanges is enabled).
   */
  onChange(callback: () => void): () => void {
    this.watchers.add(callback);
    return () => this.watchers.delete(callback);
  }
}

// Export singleton instance with default configuration
export const skillLoader = new SkillLoader();
