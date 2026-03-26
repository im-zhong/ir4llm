/**
 * Skills listing endpoint.
 *
 * GET /api/skills - List all available skills with metadata only (progressive disclosure)
 */

import { NextResponse } from "next/server";
import { skillRegistry } from "../../../lib/skills/skill-registry";

/**
 * GET /api/skills
 *
 * List all available skills with metadata.
 */
export async function GET() {
  try {
    // Initialize registry if not already
    if (!skillRegistry.isInitialized()) {
      await skillRegistry.initialize();
    }

    // Get all skills metadata
    const allMetadata = skillRegistry.getAllMetadata();

    return NextResponse.json({
      skills: allMetadata,
      total: Object.keys(allMetadata).length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to retrieve skills list",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
