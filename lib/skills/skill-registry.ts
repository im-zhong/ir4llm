/**
 * Skill registry for managing available skills.
 */

import type {
  Skill,
  SkillMetadata,
  SkillLoaderConfig,
} from "../schemas/skill-schema";
import { skillLoader } from "./skill-loader";

/**
 * Type for loader instance.
 */
type SkillLoaderInstance = typeof skillLoader;

/**
 * Registry entry containing skill and metadata.
 */
interface RegistryEntry {
  skill: Skill;
  registeredAt: Date;
}

/**
 * Singleton registry managing available skills.
 */
export class SkillRegistry {
  private static instance: SkillRegistry;
  private skills: Map<string, RegistryEntry>;
  private loader: SkillLoaderInstance;
  private initialized: boolean;

  private constructor(config?: Partial<SkillLoaderConfig>) {
    this.skills = new Map();
    // Note: skillLoader is a singleton instance, we just reference it
    this.loader = skillLoader;
    this.initialized = false;
  }

  /**
   * Get singleton instance.
   */
  static getInstance(config?: Partial<SkillLoaderConfig>): SkillRegistry {
    if (!SkillRegistry.instance) {
      SkillRegistry.instance = new SkillRegistry(config);
    }
    return SkillRegistry.instance;
  }

  /**
   * Initialize registry by loading all skills from filesystem.
   *
   * @returns Promise resolving when initialization is complete
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    const allSkills = await this.loader.loadAllSkills();

    for (const [name, skill] of Object.entries(allSkills)) {
      this.register(name, skill);
    }

    this.initialized = true;
  }

  /**
   * Check if registry has been initialized.
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Register a skill in the registry.
   *
   * @param name - Skill name
   * @param skill - Skill object
   */
  register(name: string, skill: Skill): void {
    if (!skill.metadata.name) {
      throw new Error("Skill metadata must include name field");
    }

    // Use the name from metadata as the key
    const skillName = skill.metadata.name;

    this.skills.set(skillName, {
      skill,
      registeredAt: new Date(),
    });
  }

  /**
   * Unregister a skill from the registry.
   *
   * @param name - Skill name to unregister
   * @returns True if skill was unregistered, false if not found
   */
  unregister(name: string): boolean {
    return this.skills.delete(name);
  }

  /**
   * Get a skill by name.
   *
   * @param name - Skill name
   * @returns Promise resolving to the skill or null if not found
   */
  async get(name: string): Promise<Skill | null> {
    // Check registry first
    const entry = this.skills.get(name);
    if (entry) {
      return entry.skill;
    }

    // If not in registry, try loading from filesystem
    const skill = await this.loader.loadSkill(name);
    if (skill) {
      this.register(name, skill);
      return skill;
    }

    return null;
  }

  /**
   * Check if a skill exists.
   *
   * @param name - Skill name
   * @returns True if skill exists, false otherwise
   */
  async has(name: string): Promise<boolean> {
    if (this.skills.has(name)) {
      return true;
    }

    return await this.loader.skillExists(name);
  }

  /**
   * Get all registered skill names.
   *
   * @returns Array of skill names
   */
  listNames(): string[] {
    return Array.from(this.skills.keys());
  }

  /**
   * Get all registered skills.
   *
   * @returns Record of skill names to skills
   */
  getAll(): Record<string, Skill> {
    const result: Record<string, Skill> = {};
    for (const [name, entry] of this.skills.entries()) {
      result[name] = entry.skill;
    }
    return result;
  }

  /**
   * Get metadata for all skills.
   *
   * @returns Record of skill names to skill metadata
   */
  getAllMetadata(): Record<string, SkillMetadata> {
    const result: Record<string, SkillMetadata> = {};
    for (const [name, entry] of this.skills.entries()) {
      result[name] = entry.skill.metadata;
    }
    return result;
  }

  /**
   * Search skills by name or description.
   *
   * @param query - Search query string
   * @returns Array of matching skill metadata
   */
  search(query: string): SkillMetadata[] {
    const queryLower = query.toLowerCase();
    const results: SkillMetadata[] = [];

    for (const entry of this.skills.values()) {
      const { metadata } = entry.skill;

      const nameMatch = metadata.name.toLowerCase().includes(queryLower);
      const descMatch = metadata.description.toLowerCase().includes(queryLower);

      if (nameMatch || descMatch) {
        results.push(metadata);
      }
    }

    return results;
  }

  /**
   * Get skills that depend on a given skill.
   *
   * @param skillName - Name of the skill
   * @returns Array of skill metadata that depend on the given skill
   */
  getDependents(skillName: string): SkillMetadata[] {
    const dependents: SkillMetadata[] = [];

    for (const entry of this.skills.values()) {
      const { metadata } = entry.skill;

      if (
        metadata.dependencies &&
        metadata.dependencies.includes(skillName)
      ) {
        dependents.push(metadata);
      }
    }

    return dependents;
  }

  /**
   * Reload a skill from filesystem.
   *
   * @param name - Skill name to reload
   * @returns Promise resolving to the reloaded skill or null if not found
   */
  async reload(name: string): Promise<Skill | null> {
    // Remove from registry
    this.unregister(name);

    // Reload from filesystem
    const skill = await this.loader.reloadSkill(name);
    if (skill) {
      this.register(name, skill);
    }

    return skill;
  }

  /**
   * Reload all skills from filesystem.
   *
   * @returns Promise resolving when reload is complete
   */
  async reloadAll(): Promise<void> {
    // Clear registry
    this.skills.clear();

    // Reload from filesystem
    const allSkills = await this.loader.reloadAllSkills();

    for (const [name, skill] of Object.entries(allSkills)) {
      this.register(name, skill);
    }
  }

  /**
   * Clear the registry.
   */
  clear(): void {
    this.skills.clear();
  }

  /**
   * Get registry statistics.
   */
  getStats(): {
    totalSkills: number;
    initialized: boolean;
    loaderCacheStats: { size: number; entries: string[] };
  } {
    return {
      totalSkills: this.skills.size,
      initialized: this.initialized,
      loaderCacheStats: this.loader.getCacheStats(),
    };
  }
}

// Export singleton instance
export const skillRegistry = SkillRegistry.getInstance();
