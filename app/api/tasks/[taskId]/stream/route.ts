/**
 * Stream API - SSE for real-time task execution events.
 */

import { NextRequest } from "next/server";

import { eventRepository } from "@/lib/repositories";

/**
 * GET /api/tasks/[taskId]/stream - SSE stream of execution events.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  const { taskId } = await Promise.resolve(params);

  const encoder = new TextEncoder();

  // Create a readable stream for SSE
  const stream = new ReadableStream({
    async start(controller) {
      let lastEventCount = 0;
      let isRunning = true;

      // Helper function to send SSE event
      const sendEvent = (data: any, event?: string) => {
        const lines: string[] = [];

        if (event) {
          lines.push(`event: ${event}`);
        }

        lines.push(`data: ${JSON.stringify(data)}`);
        lines.push(""); // Empty line to end the event

        controller.enqueue(encoder.encode(lines.join("\n")));
      };

      // Send initial connection event
      sendEvent({
        type: "connected",
        task_id: taskId,
        timestamp: new Date().toISOString(),
      }, "connection");

      // Poll for new events
      const pollInterval = setInterval(async () => {
        if (!isRunning) {
          clearInterval(pollInterval);
          return;
        }

        try {
          // Get events since last check
          const events = eventRepository.getEvents(taskId, 100);

          // Send new events
          if (events.length > lastEventCount) {
            for (let i = lastEventCount; i < events.length; i++) {
              const event = events[i];
              sendEvent({
                event_id: event.event_id,
                task_id: event.task_id,
                step_id: event.step_id,
                type: event.type,
                payload: event.payload,
                timestamp: event.timestamp.toISOString(),
              }, event.type);
            }

            lastEventCount = events.length;
          }

          // Check if task is completed
          const taskState = await import("@/lib/repositories").then(
            m => m.taskRepository.getTaskState(taskId)
          );

          if (taskState && (taskState.status === "completed" || taskState.status === "failed")) {
            // Send final state event
            sendEvent({
              type: "TASK_FINAL_STATE",
              task_id: taskId,
              status: taskState.status,
              current_step: taskState.current_step,
              timestamp: new Date().toISOString(),
            }, "final");

            // Close the stream
            clearInterval(pollInterval);
            isRunning = false;
            controller.close();
          }

        } catch (error) {
          console.error("Error polling events:", error);
          sendEvent({
            type: "error",
            message: error instanceof Error ? error.message : String(error),
          }, "error");
        }
      }, 500); // Poll every 500ms

      // Clean up on client disconnect
      request.signal.addEventListener("abort", () => {
        isRunning = false;
        clearInterval(pollInterval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
