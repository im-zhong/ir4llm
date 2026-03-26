/**
 * Streaming API - SSE endpoint for real-time execution updates.
 */

import { NextRequest } from "next/server";

/**
 * GET /api/planning-sessions/[sessionId]/stream - SSE stream for execution updates.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  // Create a ReadableStream for SSE
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial connection message
      const data = {
        type: "connected",
        session_id: sessionId,
        timestamp: new Date().toISOString(),
      };

      controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      // Poll for session updates
      const pollInterval = setInterval(async () => {
        try {
          const response = await fetch(
            `${request.nextUrl.origin}/api/planning-sessions/${sessionId}`,
            { cache: "no-store" }
          );

          if (!response.ok) {
            clearInterval(pollInterval);
            controller.close();
            return;
          }

          const session = await response.json();

          // Send session update
          const updateData = {
            type: "session_update",
            session_id: session.session_id,
            phase: session.phase,
            updated_at: session.updated_at,
          };

          controller.enqueue(encoder.encode(`data: ${JSON.stringify(updateData)}\n\n`));

          // If session is completed, stop polling
          if (session.phase === "completed") {
            clearInterval(pollInterval);
            const completedData = {
              type: "completed",
              session_id: session.session_id,
              variables: session.variables,
              timestamp: new Date().toISOString(),
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(completedData)}\n\n`));
            controller.close();
          }
        } catch (error) {
          console.error("Error polling for session updates:", error);
          // Keep polling on error
        }
      }, 1000); // Poll every second

      // Clean up interval when client disconnects
      request.signal.addEventListener("abort", () => {
        clearInterval(pollInterval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
    },
  });
}
