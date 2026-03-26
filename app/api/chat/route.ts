/**
 * Chat API endpoint - Simple chat mode with streaming responses
 */

import { NextRequest } from 'next/server'
import { llmClient } from '@/lib/llm/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { messages } = body

    if (!Array.isArray(messages)) {
      return new Response('Messages must be an array', { status: 400 })
    }

    // Create a ReadableStream for SSE
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Generate response from LLM
          for await (const chunk of llmClient.chatStream(messages)) {
            try {
              const data = `data: ${JSON.stringify({ chunk })}\n\n`
              controller.enqueue(encoder.encode(data))
            } catch (enqueueError) {
              if (enqueueError instanceof Error && enqueueError.message.includes('already closed')) {
                console.log('Stream already closed by client')
                break
              }
              throw enqueueError
            }
          }

          // Send completion signal if not already closed
          try {
            controller.enqueue(encoder.encode('data: [DONE]\n\n'))
            controller.close()
          } catch (closeError) {
            // Ignore errors if already closed
            if (closeError instanceof Error && !closeError.message.includes('already closed')) {
              console.error('Error closing stream:', closeError)
            }
          }
        } catch (error) {
          console.error('Chat stream error:', error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`))
            controller.close()
          } catch (closeError) {
            // Ignore errors if already closed
            if (closeError instanceof Error && !closeError.message.includes('already closed')) {
              console.error('Error closing stream after error:', closeError)
            }
          }
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
