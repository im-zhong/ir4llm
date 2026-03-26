/**
 * Security controls for skill execution.
 */

import {
  validateSkillName,
  validateSkillDescription,
} from "../skills/skill-parser";
import type {
  SkillMetadata,
  SkillValidationResult,
} from "../schemas/skill-schema";

/**
 * Skill security configuration.
 */
export interface SkillSecurityConfig {
  maxSkillNameLength: number;
  maxSkillDescriptionLength: number;
  maxSkillSizeBytes: number;
  allowAutoCreation: boolean;
  allowedSkillPaths: string[];
}

/**
 * Create a validation result.
 */
function createValidationResult(
  isValid: boolean = true,
  errors: string[] = [],
  warnings: string[] = []
): SkillValidationResult {
  return { isValid, errors, warnings };
}

/**
 * Security manager for validating and configuring skill execution.
 */
export class SkillSecurityManager {
  private static readonly DEFAULT_CONFIG: SkillSecurityConfig = {
    maxSkillNameLength: 64,
    maxSkillDescriptionLength: 200,
    maxSkillSizeBytes: 10 * 1024 * 1024, // 10MB
    allowAutoCreation: process.env.SKILLS_ENABLE_AUTO_CREATION !== "false",
    allowedSkillPaths: process.env.SKILLS_ALLOWED_PATHS
      ? process.env.SKILLS_ALLOWED_PATHS.split(",").map((p) => p.trim())
      : ["./skills/"],
  };

  /**
   * Get the current security configuration.
   */
  static getConfig(): SkillSecurityConfig {
    return { ...this.DEFAULT_CONFIG };
  }

  /**
   * Validate a skill name according to security rules.
   *
   * @param name - Skill name to validate
   * @returns Validation result
   */
  static validateSkillName(name: string): SkillValidationResult {
    const result = createValidationResult();

    // Use parser validation
    const parserValidation = validateSkillName(name);
    if (!parserValidation.isValid) {
      result.errors.push(...parserValidation.errors);
      result.isValid = false;
    }

    // Additional security checks
    if (!name || typeof name !== "string") {
      result.errors.push("Skill name must be a non-empty string");
      result.isValid = false;
      return result;
    }

    // Check length limit
    if (name.length > this.DEFAULT_CONFIG.maxSkillNameLength) {
      result.errors.push(
        `Skill name exceeds maximum length of ${this.DEFAULT_CONFIG.maxSkillNameLength} characters`
      );
      result.isValid = false;
    }

    // Prevent path traversal attempts
    if (name.includes("..") || name.includes("/") || name.includes("\\")) {
      result.errors.push("Skill name contains path traversal characters");
      result.isValid = false;
    }

    // Prevent shell injection patterns
    const dangerousPatterns = [
      ";", "|", "&", "$(", "`", "$", "\n", "\r",
      "rm -rf", "eval(", "exec(", "system(",
    ];

    for (const pattern of dangerousPatterns) {
      if (name.includes(pattern)) {
        result.errors.push(`Skill name contains dangerous pattern: ${pattern}`);
        result.isValid = false;
      }
    }

    return result;
  }

  /**
   * Validate a skill description according to security rules.
   *
   * @param description - Skill description to validate
   * @returns Validation result
   */
  static validateSkillDescription(description: string): SkillValidationResult {
    const result = createValidationResult();

    // Use parser validation
    const parserValidation = validateSkillDescription(description);
    if (!parserValidation.isValid) {
      result.errors.push(...parserValidation.errors);
      result.isValid = false;
    }

    // Additional security checks
    if (!description || typeof description !== "string") {
      result.errors.push("Skill description must be a non-empty string");
      result.isValid = false;
      return result;
    }

    // Check length limit
    if (description.length > this.DEFAULT_CONFIG.maxSkillDescriptionLength) {
      result.errors.push(
        `Skill description exceeds maximum length of ${this.DEFAULT_CONFIG.maxSkillDescriptionLength} characters`
      );
      result.isValid = false;
    }

    return result;
  }

  /**
   * Validate skill metadata.
   *
   * @param metadata - Skill metadata to validate
   * @returns Validation result
   */
  static validateSkillMetadata(metadata: SkillMetadata): SkillValidationResult {
    const result = createValidationResult();

    // Validate name
    const nameResult = this.validateSkillName(metadata.name);
    if (!nameResult.isValid) {
      result.errors.push(...nameResult.errors);
      result.isValid = false;
    }

    // Validate description
    const descResult = this.validateSkillDescription(metadata.description);
    if (!descResult.isValid) {
      result.errors.push(...descResult.errors);
      result.isValid = false;
    }

    // Validate dependencies if present
    if (metadata.dependencies) {
      for (const dep of metadata.dependencies) {
        const depResult = this.validateSkillName(dep);
        if (!depResult.isValid) {
          depResult.errors.forEach((err) =>
            result.warnings.push(`Invalid dependency '${dep}': ${err}`)
          );
        }
      }
    }

    return result;
  }

  /**
   * Validate skill path to prevent path traversal.
   *
   * @param path - Path to validate
   * @returns Validation result
   */
  static validateSkillPath(path: string): SkillValidationResult {
    const result = createValidationResult();

    if (!path || typeof path !== "string") {
      result.errors.push("Skill path must be a non-empty string");
      result.isValid = false;
      return result;
    }

    // Check for path traversal
    if (path.includes("..") || path.includes("~")) {
      result.errors.push("Skill path contains parent directory reference");
      result.isValid = false;
    }

    // Check for restricted system paths
    const restrictedPaths = [
      "/etc/", "/sys/", "/proc/", "/root/", "/home/",
      ".ssh/", ".env", ".git/", "node_modules/",
    ];

    for (const restricted of restrictedPaths) {
      if (path.includes(restricted)) {
        result.errors.push(`Skill path references restricted location: ${restricted}`);
        result.isValid = false;
      }
    }

    return result;
  }

  /**
   * Sanitize skill content before execution to remove potential security risks.
   *
   * @param content - Raw skill content
   * @returns Sanitized content
   */
  static sanitizeSkillContent(content: string): string {
    if (!content || typeof content !== "string") {
      return "";
    }

    // Remove potentially dangerous patterns (basic sanitization)
    let sanitized = content;

    // Remove shell command injection attempts
    const shellPatterns = [
      /\$\([^)]*\)/g, // $()
      /`[^`]*`/g, // backticks
      /&&\s*[a-zA-Z]/g, // command chaining
      /\|\s*[a-zA-Z]/g, // piping to commands
    ];

    for (const pattern of shellPatterns) {
      sanitized = sanitized.replace(pattern, "[REDACTED]");
    }

    // Remove eval/exec patterns (basic detection)
    const codePatterns = [
      /eval\s*\(/gi,
      /exec\s*\(/gi,
      /Function\s*\(/gi,
      /system\s*\(/gi,
    ];

    for (const pattern of codePatterns) {
      sanitized = sanitized.replace(pattern, "[REDACTED]");
    }

    return sanitized;
  }

  /**
   * Check if a skill content is considered dangerous.
   *
   * @param content - Skill content to check
   * @returns True if content is dangerous
   */
  static isDangerousSkillContent(content: string): boolean {
    if (!content || typeof content !== "string") {
      return false;
    }

    const contentLower = content.toLowerCase();

    // Check for dangerous patterns
    const dangerousPatterns = [
      "rm -rf", "format", "del /f", "sudo", "chmod 777",
      "curl -X DELETE", "curl -X PUT", "dd if=", ":(){ :|:& };:",
      "wget -qO-", "nc -l", "mkfifo", "bash -i",
      "eval(", "exec(", "system(", "shell_exec(",
      "__import__('os')", "subprocess.call", "os.system",
    ];

    for (const pattern of dangerousPatterns) {
      if (contentLower.includes(pattern.toLowerCase())) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if auto-creation is enabled.
   *
   * @returns True if auto-creation is enabled
   */
  static isAutoCreationEnabled(): boolean {
    return this.DEFAULT_CONFIG.allowAutoCreation;
  }

  /**
   * Check if a path is allowed for skill operations.
   *
   * @param path - Path to check
   * @returns True if path is allowed
   */
  static isAllowedPath(path: string): boolean {
    const { allowedSkillPaths } = this.DEFAULT_CONFIG;

    // If no restrictions, allow all
    if (allowedSkillPaths.length === 0) {
      return true;
    }

    // Check if path matches any allowed path
    for (const allowed of allowedSkillPaths) {
      if (path.startsWith(allowed)) {
        return true;
      }
    }

    return false;
  }
}

// Export singleton instance
export const skillSecurityManager = SkillSecurityManager;
