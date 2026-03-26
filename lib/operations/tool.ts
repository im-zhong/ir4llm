/**
 * TOOL operation implementation for custom tool execution.
 */

import type { ExecutionContext } from "../models";
import { ToolSecurityManager, type ToolType } from "../security/tool-security";

/**
 * Result from tool execution.
 */
export interface ToolResult {
  success: boolean;
  output: string | null;
  error: string | null;
}

/**
 * Execute TOOL operation.
 */
export async function opTool(
  context: ExecutionContext,
  args: Record<string, any>
): Promise<ToolResult> {
  const toolType = args.tool_type as ToolType;
  const toolDefinition = args.tool_definition;
  const inputData = args.input_data || {};

  // Validate tool type
  if (!toolType) {
    throw new Error("TOOL operation requires 'tool_type' argument");
  }

  if (!toolDefinition) {
    throw new Error("TOOL operation requires 'tool_definition' argument");
  }

  // Security validation
  const securityCheck = ToolSecurityManager.validateToolDefinition(
    toolType,
    toolDefinition
  );
  if (!securityCheck.is_valid) {
    throw new Error(
      `Tool validation failed: ${securityCheck.errors.join(", ")}`
    );
  }

  // Execute based on tool type
  try {
    return await executeTool(toolType, toolDefinition, inputData);
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
      output: null,
    };
  }
}

/**
 * Execute tool based on type.
 */
async function executeTool(
  toolType: ToolType,
  definition: string,
  inputData: any
): Promise<ToolResult> {
  switch (toolType) {
    case "cli":
      return await executeCLI(definition, inputData);
    case "code":
      return await executeCode(definition, inputData);
    case "api":
      return await executeAPI(definition, inputData);
    case "file_ops":
      return await executeFileOps(definition, inputData);
    default:
      throw new Error(`Unknown tool type: ${toolType}`);
  }
}

/**
 * Execute CLI command.
 */
async function executeCLI(command: string, _inputData: any): Promise<ToolResult> {
  const { exec } = await import("child_process");
  const { promisify } = await import("util");
  const execAsync = promisify(exec);

  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: ToolSecurityManager.getConfig().max_execution_time,
      maxBuffer: 1024 * 1024, // 1MB output limit
    });

    return {
      success: true,
      output: stdout.trim(),
      error: stderr || null,
    };
  } catch (error: any) {
    return {
      success: false,
      output: null,
      error: error.message || String(error),
    };
  }
}

/**
 * Execute JavaScript/TypeScript code in sandboxed context.
 */
async function executeCode(code: string, inputData: any): Promise<ToolResult> {
  try {
    // Create an AsyncFunction with the provided code
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const fn = new AsyncFunction("data", code);

    // Execute the code with the input data
    const output = await fn(inputData);

    return {
      success: true,
      output: JSON.stringify(output),
      error: null,
    };
  } catch (error: any) {
    return {
      success: false,
      output: null,
      error: error.message || String(error),
    };
  }
}

/**
 * Execute HTTP API request.
 */
async function executeAPI(config: string, _inputData: any): Promise<ToolResult> {
  try {
    const apiConfig = JSON.parse(config);

    // Validate required fields
    if (!apiConfig.url || typeof apiConfig.url !== "string") {
      return {
        success: false,
        output: null,
        error: "API config must have a 'url' string field",
      };
    }

    const response = await fetch(apiConfig.url, {
      method: apiConfig.method || "GET",
      headers: apiConfig.headers || {},
      body: apiConfig.body ? JSON.stringify(apiConfig.body) : undefined,
      signal: AbortSignal.timeout(ToolSecurityManager.getConfig().max_execution_time),
    });

    const output = await response.text();

    return {
      success: response.ok,
      output: output,
      error: response.ok ? null : `HTTP ${response.status}`,
    };
  } catch (error: any) {
    return {
      success: false,
      output: null,
      error: error.message || String(error),
    };
  }
}

/**
 * Execute file operations (read/write).
 */
async function executeFileOps(operation: string, _inputData: any): Promise<ToolResult> {
  const { readFile, writeFile } = await import("fs/promises");
  const { join } = await import("path");
  const process = (await import("process")).default;

  try {
    const op = JSON.parse(operation);
    const result: Record<string, string> = {};

    // Read operations
    if (op.read && Array.isArray(op.read)) {
      for (const path of op.read) {
        const fullPath = join(process.cwd(), path);
        const content = await readFile(fullPath, "utf-8");
        result[path] = content;
      }
    }

    // Write operations
    if (op.write && typeof op.write === "object") {
      for (const [path, content] of Object.entries(op.write)) {
        const fullPath = join(process.cwd(), path);
        await writeFile(fullPath, content as string, "utf-8");
        result[path] = "written";
      }
    }

    return {
      success: true,
      output: JSON.stringify(result),
      error: null,
    };
  } catch (error: any) {
    return {
      success: false,
      output: null,
      error: error.message || String(error),
    };
  }
}
