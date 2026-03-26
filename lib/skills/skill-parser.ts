/**
 * Skill parser for extracting metadata and content from Skill.md files.
 */

import type {
  Skill,
  SkillMetadata,
  SkillValidationResult,
} from "../schemas/skill-schema";

/**
 * Parse a Skill.md file and extract metadata and content.
 *
 * @param content - The raw content of Skill.md file
 * @param skillPath - The path to the skill directory
 * @returns Parsed Skill object
 * @throws Error if parsing fails or validation fails
 */
export async function parseSkillFile(
  content: string,
  skillPath: string
): Promise<Skill> {
  // Split frontmatter from content
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);

  if (!frontmatterMatch) {
    throw new Error(
      "Invalid Skill.md format: missing YAML frontmatter. " +
        "Expected format: ---\\nkey: value\\n---\\ncontent"
    );
  }

  const [, frontmatterStr, bodyContent] = frontmatterMatch;

  // Parse YAML frontmatter
  let metadata: SkillMetadata;
  try {
    metadata = parseYAML(frontmatterStr);
  } catch (error) {
    throw new Error(
      `Failed to parse YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`
    );
  }

  // Validate required fields
  const validation = validateSkillMetadata(metadata);
  if (!validation.isValid) {
    throw new Error(
      `Skill metadata validation failed: ${validation.errors.join(", ")}`
    );
  }

  // Return structured skill object
  return {
    metadata,
    content: bodyContent.trim(),
    path: skillPath,
    loadedAt: new Date(),
  };
}

/**
 * Parse YAML frontmatter string into object.
 * Simple YAML parser supporting basic types.
 */
function parseYAML(yamlStr: string): any {
  const result: any = {};
  const lines = yamlStr.trim().split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue; // Skip empty lines and comments
    }

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) {
      continue; // Skip lines without colon
    }

    const key = line.substring(0, colonIndex).trim();
    const valueStr = line.substring(colonIndex + 1).trim();

    // Parse value
    if (valueStr.startsWith("[") && valueStr.endsWith("]")) {
      // Array
      result[key] = valueStr
        .slice(1, -1)
        .split(",")
        .map((item) => item.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else if (valueStr === "true") {
      result[key] = true;
    } else if (valueStr === "false") {
      result[key] = false;
    } else if (valueStr === "null") {
      result[key] = null;
    } else if (valueStr.match(/^\d+$/)) {
      result[key] = parseInt(valueStr, 10);
    } else if (valueStr.match(/^\d+\.\d+$/)) {
      result[key] = parseFloat(valueStr);
    } else {
      // String value, remove quotes if present
      result[key] =
        valueStr.startsWith('"') && valueStr.endsWith('"')
          ? valueStr.slice(1, -1)
          : valueStr.startsWith("'") && valueStr.endsWith("'")
          ? valueStr.slice(1, -1)
          : valueStr;
    }
  }

  return result;
}

/**
 * Validate skill metadata according to schema rules.
 */
export function validateSkillMetadata(
  metadata: SkillMetadata
): SkillValidationResult {
  const result: SkillValidationResult = {
    isValid: true,
    errors: [],
    warnings: [],
  };

  // Validate name
  if (!metadata.name) {
    result.errors.push("Metadata missing required field: name");
    result.isValid = false;
  } else {
    const nameValidation = validateSkillName(metadata.name);
    if (!nameValidation.isValid) {
      result.errors.push(...nameValidation.errors);
      result.isValid = false;
    }
  }

  // Validate description
  if (!metadata.description) {
    result.errors.push("Metadata missing required field: description");
    result.isValid = false;
  } else {
    const descValidation = validateSkillDescription(metadata.description);
    if (!descValidation.isValid) {
      result.errors.push(...descValidation.errors);
      result.isValid = false;
    }
  }

  // Validate dependencies if present
  if (metadata.dependencies) {
    for (const dep of metadata.dependencies) {
      const depValidation = validateSkillName(dep);
      if (!depValidation.isValid) {
        result.warnings.push(
          `Invalid dependency name '${dep}': ${depValidation.errors.join(", ")}`
        );
      }
    }
  }

  return result;
}

/**
 * Helper function to create a validation result.
 */
export function createValidationResult(
  isValid: boolean = true,
  errors: string[] = [],
  warnings: string[] = []
): SkillValidationResult {
  return { isValid, errors, warnings };
}

/**
 * Validate skill name format.
 * Rules: lowercase, hyphens only, max 64 characters.
 */
export function validateSkillName(name: string): SkillValidationResult {
  const result: SkillValidationResult = {
    isValid: true,
    errors: [],
    warnings: [],
  };

  if (!name || typeof name !== "string") {
    result.errors.push("Skill name must be a non-empty string");
    result.isValid = false;
    return result;
  }

  // Check length
  if (name.length > 64) {
    result.errors.push("Skill name exceeds maximum length of 64 characters");
    result.isValid = false;
  }

  // Check format: lowercase letters, numbers, hyphens only
  if (!/^[a-z0-9-]+$/.test(name)) {
    result.errors.push(
      "Skill name must contain only lowercase letters, numbers, and hyphens"
    );
    result.isValid = false;
  }

  // Check starts and ends with alphanumeric
  if (name.startsWith("-") || name.endsWith("-")) {
    result.errors.push("Skill name cannot start or end with a hyphen");
    result.isValid = false;
  }

  // Check no consecutive hyphens
  if (name.includes("--")) {
    result.errors.push("Skill name cannot contain consecutive hyphens");
    result.isValid = false;
  }

  return result;
}

/**
 * Validate skill description.
 * Rule: max 200 characters.
 */
export function validateSkillDescription(
  description: string
): SkillValidationResult {
  const result: SkillValidationResult = {
    isValid: true,
    errors: [],
    warnings: [],
  };

  if (!description || typeof description !== "string") {
    result.errors.push("Skill description must be a non-empty string");
    result.isValid = false;
    return result;
  }

  if (description.length > 200) {
    result.errors.push(
      "Skill description exceeds maximum length of 200 characters"
    );
    result.isValid = false;
  }

  return result;
}
