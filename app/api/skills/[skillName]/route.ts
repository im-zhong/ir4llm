/**
 * Skill detail endpoint.
 *
 * GET /api/skills/[skillName] - Get full skill content including additional files
 * DELETE /api/skills/[skillName] - Delete a skill
 */

import { NextRequest, NextResponse } from "next/server";
import { skillRegistry } from "../../../../lib/skills/skill-registry";
import { skillCreatorService } from "../../../../lib/services/skill-creator-service";

/**
 * GET /api/skills/[skillName]
 *
 * Get full skill content including Skill.md and additional files.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ skillName: string }> }
) {
  try {
    // Initialize registry if not already
    if (!skillRegistry.isInitialized()) {
      await skillRegistry.initialize();
    }

    const { skillName } = await context.params;

    // Get skill
    const skill = await skillRegistry.get(skillName);

    if (!skill) {
      return NextResponse.json(
        { error: `Skill '${skillName}' not found` },
        { status: 404 }
      );
    }

    // Return full skill content
    return NextResponse.json({
      name: skill.metadata.name,
      description: skill.metadata.description,
      version: skill.metadata.version,
      author: skill.metadata.author,
      dependencies: skill.metadata.dependencies,
      content: skill.content,
      additionalFiles: skill.additionalFiles || {},
      path: skill.path,
      loadedAt: skill.loadedAt,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to retrieve skill",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/skills/[skillName]
 *
 * Delete a skill from the registry and filesystem.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ skillName: string }> }
) {
  try {
    const { skillName } = await context.params;

    // Delete skill
    const result = await skillCreatorService.deleteSkill(skillName);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to delete skill" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: `Skill '${skillName}' deleted successfully`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to delete skill",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
