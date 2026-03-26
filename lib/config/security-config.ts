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
