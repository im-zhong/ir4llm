/**
 * Security controls for tool execution.
 */

import { defaultToolSecurityConfig, type ToolSecurityConfiguration } from "../config/security-config";

export type ToolType = "cli" | "code" | "api" | "file_ops";

export interface ToolSecurityConfig {
  max_execution_time: number;  // milliseconds
  max_memory_mb: number;
  allowed_tool_types: Set<ToolType>;
  allow_dangerous_commands: boolean;
}

/**
 * Validation result for tool definitions.
 */
export class ToolValidationResult {
  is_valid: boolean;
  errors: string[];

  constructor(isValid: boolean = true, errors: string[] = []) {
    this.is_valid = isValid;
    this.errors = errors;
  }

  addError(error: string): void {
    this.errors.push(error);
    this.is_valid = false;
  }

  merge(other: ToolValidationResult): void {
    if (!other.is_valid) {
      this.is_valid = false;
      this.errors.push(...other.errors);
    }
  }
}

/**
 * Security manager for validating and configuring tool execution.
 */
export class ToolSecurityManager {
  private static readonly DEFAULT_CONFIG: ToolSecurityConfig = {
    max_execution_time: defaultToolSecurityConfig.execution_timeout_ms,
    max_memory_mb: defaultToolSecurityConfig.max_memory_mb,
    allowed_tool_types: new Set(defaultToolSecurityConfig.enabled_tool_types as ToolType[]),
    allow_dangerous_commands: defaultToolSecurityConfig.allow_dangerous_commands,
  };

  private static readonly DANGEROUS_COMMANDS = new Set([
    "rm -rf", "format", "del /f", "sudo", "chmod 777",
    "curl -X DELETE", "curl -X PUT", "dd if=", ":(){ :|:& };:",
  ]);

  /**
   * Get the current security configuration.
   */
  static getConfig(): ToolSecurityConfig {
    return this.DEFAULT_CONFIG;
  }

  /**
   * Validate a tool definition before execution.
   */
  static validateToolDefinition(toolType: ToolType, definition: string): ToolValidationResult {
    const result = new ToolValidationResult(true);

    // Check tool type is allowed
    if (!this.DEFAULT_CONFIG.allowed_tool_types.has(toolType)) {
      result.addError(`Tool type '${toolType}' is not allowed`);
      return result;
    }

    // Check for dangerous patterns
    if (!this.DEFAULT_CONFIG.allow_dangerous_commands) {
      const definitionLower = definition.toLowerCase();
      for (const dangerous of this.DANGEROUS_COMMANDS) {
        if (definitionLower.includes(dangerous.toLowerCase())) {
          result.addError(`Tool definition contains dangerous command: ${dangerous}`);
        }
      }
    }

    // Additional type-specific validation
    switch (toolType) {
      case "code":
        if (definition.includes("eval(") || definition.includes("Function(")) {
          result.addError("Tool definition contains potentially dangerous eval/Function");
        }
        break;
      case "api":
        try {
          const apiConfig = JSON.parse(definition);
          if (typeof apiConfig.url !== "string") {
            result.addError("API config must have a 'url' string field");
          }
          // Check for internal/local URLs
          if (apiConfig.url && (apiConfig.url.includes("localhost") || apiConfig.url.includes("127.0.0.1"))) {
            result.addError("API config cannot reference localhost/internal addresses");
          }
        } catch {
          result.addError("API tool definition must be valid JSON");
        }
        break;
      case "file_ops":
        try {
          const fileOp = JSON.parse(definition);
          // Check for path traversal attempts
          const checkPath = (path: string) => {
            if (path.includes("..")) {
              result.addError("File path contains parent directory reference (..)");
            }
            if (path.startsWith("/etc/") || path.startsWith("/sys/") || path.startsWith("/proc/")) {
              result.addError(`File path references restricted system directory: ${path}`);
            }
          };
          if (Array.isArray(fileOp.read)) {
            fileOp.read.forEach(checkPath);
          }
          if (typeof fileOp.write === "object") {
            Object.keys(fileOp.write).forEach(checkPath);
          }
        } catch {
          result.addError("File ops tool definition must be valid JSON");
        }
        break;
    }

    return result;
  }

  /**
   * Check if a command is considered dangerous.
   */
  static isDangerousCommand(command: string): boolean {
    const commandLower = command.toLowerCase();
    for (const dangerous of this.DANGEROUS_COMMANDS) {
      if (commandLower.includes(dangerous.toLowerCase())) {
        return true;
      }
    }
    return false;
  }
}
