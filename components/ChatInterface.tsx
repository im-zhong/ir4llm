/**
 * ChatInterface Component - Modern main chat container
 */

"use client"

import React, { useState, useEffect, useRef } from 'react'
import { ChatHeader } from './ChatHeader'
import { MessageBubble, ChatMessage } from './MessageBubble'
import { ChatInput } from './ChatInput'
import { ChatMode } from './ModeToggle'

interface ChatInterfaceProps {
  initialMode?: ChatMode
}

export function ChatInterface({ initialMode = 'simple' }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [mode, setMode] = useState<ChatMode>(initialMode)
  const [isStreaming, setIsStreaming] = useState(false)
  const [currentTaskId, setCurrentTaskId] = useState<string | undefined>()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Load chat history and mode from LocalStorage on mount
  useEffect(() => {
    loadChatHistory()
    loadModePreference()
  }, [])

  // Save chat history after each message update
  useEffect(() => {
    if (messages.length > 0) {
      saveChatHistory()
    }
  }, [messages])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadChatHistory = () => {
    try {
      const saved = localStorage.getItem('ir4llm-chat-history')
      if (saved) {
        const parsed = JSON.parse(saved)
        setMessages(parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        })))
      }
    } catch (error) {
      console.error('Error loading chat history:', error)
    }
  }

  const saveChatHistory = () => {
    try {
      const history = messages.slice(-100) // Keep last 100 messages
      localStorage.setItem('ir4llm-chat-history', JSON.stringify(history))
    } catch (error) {
      console.error('Error saving chat history:', error)
    }
  }

  const loadModePreference = () => {
    try {
      const saved = localStorage.getItem('ir4llm-chat-mode')
      if (saved && (saved === 'simple' || saved === 'ir4llm')) {
        setMode(saved as ChatMode)
      }
    } catch (error) {
      console.error('Error loading mode preference:', error)
    }
  }

  const saveModePreference = (newMode: ChatMode) => {
    try {
      localStorage.setItem('ir4llm-chat-mode', newMode)
    } catch (error) {
      console.error('Error saving mode preference:', error)
    }
  }

  const handleModeChange = (newMode: ChatMode) => {
    setMode(newMode)
    saveModePreference(newMode)
  }

  const handleClearChat = () => {
    setMessages([])
    setCurrentTaskId(undefined)
    localStorage.removeItem('ir4llm-chat-history')
  }

  const handleSendMessage = async (content: string) => {
    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    if (mode === 'simple') {
      await handleSimpleChat(content)
    } else {
      await handleIR4LLMChat(content)
    }
  }

  const handleSimpleChat = async (content: string) => {
    setIsStreaming(true)

    // Create assistant message for streaming
    const assistantMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    }
    setMessages(prev => [...prev, assistantMessage])

    try {
      // Filter messages to only send non-empty messages (exclude the empty assistant message we just created)
      const messagesToSend = messages
        .filter(m => m.content.trim() !== '')
        .map(m => ({ role: m.role, content: m.content }))

      // Add the current user message
      messagesToSend.push({ role: 'user', content })

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messagesToSend })
      })

      if (!response.ok) {
        throw new Error('Failed to get response from chat API')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        let fullContent = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') continue

              try {
                const parsed = JSON.parse(data)
                if (parsed.chunk) {
                  fullContent += parsed.chunk
                  setMessages(prev =>
                    prev.map(m =>
                      m.id === assistantMessage.id
                        ? { ...m, content: fullContent }
                        : m
                    )
                  )
                } else if (parsed.error) {
                  throw new Error(parsed.error)
                }
              } catch (e) {
                console.error('Error parsing SSE data:', e)
              }
            }
          }
        }
      }

      // Mark streaming as complete
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMessage.id
            ? { ...m, isStreaming: false }
            : m
        )
      )
    } catch (error) {
      console.error('Error in simple chat:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMessage.id
            ? { ...m, content: `Error: ${errorMessage}`, isStreaming: false }
            : m
        )
      )
    } finally {
      setIsStreaming(false)
    }
  }

  const handleIR4LLMChat = async (content: string) => {
    setIsStreaming(true)

    try {
      // Create task
      const createResponse = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_input: content })
      })

      if (!createResponse.ok) {
        throw new Error('Failed to create task')
      }

      const createData = await createResponse.json()
      const taskId = createData.task_id
      setCurrentTaskId(taskId)

      // Add assistant message showing plan generation
      const planMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Creating task and generating plan...\n\nTask ID: ${taskId}`,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, planMessage])

      // Run task
      const runResponse = await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST'
      })

      if (!runResponse.ok) {
        throw new Error('Failed to run task')
      }

      // Stream events
      const streamResponse = await fetch(`/api/tasks/${taskId}/stream`)
      if (!streamResponse.ok) {
        throw new Error('Failed to stream task events')
      }

      const reader = streamResponse.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        let eventContent = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') continue

              try {
                const event = JSON.parse(data)
                const eventText = formatEvent(event)
                eventContent += eventText

                setMessages(prev =>
                  prev.map(m =>
                    m.id === planMessage.id
                      ? { ...m, content: eventContent }
                      : m
                  )
                )
              } catch (e) {
                console.error('Error parsing event:', e)
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error in IR4LLM mode:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      setMessages(prev => [...prev, {
        id: (Date.now() + 2).toString(),
        role: 'assistant',
        content: `Error: ${errorMessage}`,
        timestamp: new Date()
      }])
    } finally {
      setIsStreaming(false)
    }
  }

  const formatEvent = (event: any): string => {
    const eventType = event.event_type || 'unknown'
    const timestamp = event.timestamp || new Date().toISOString()

    switch (eventType) {
      case 'plan_generated':
        return `\n\n**Plan Generated:**\n\`\`\`\n${event.plan?.steps?.map((s: any) => `- ${s.op}: ${JSON.stringify(s.args)}`).join('\n') || 'No steps'}\n\`\`\``
      case 'step_started':
        return `\n\n**Step Started:** ${event.step_id}\n`
      case 'step_completed':
        return `\n\n**Step Completed:** ${event.step_id}\n`
      case 'step_failed':
        return `\n\n**Step Failed:** ${event.step_id}\n\`\`\`\n${event.error || 'Unknown error'}\n\`\`\`\n`
      case 'task_completed':
        return `\n\n**Task Completed Successfully** ✅\n\n${formatResult(event.result)}`
      case 'task_failed':
        return `\n\n**Task Failed** ❌\n\`\`\`\n${event.error || 'Unknown error'}\n\`\`\`\n`
      default:
        return `\n\n**Event:** ${eventType}\n\`\`\`\n${JSON.stringify(event, null, 2)}\n\`\`\`\n`
    }
  }

  const formatResult = (result: any): string => {
    if (!result) return ''
    if (typeof result === 'string') return result
    if (result.result) return result.result
    if (result.artifacts) return JSON.stringify(result.artifacts, null, 2)
    return JSON.stringify(result, null, 2)
  }

  const canSwitchMode = !isStreaming

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-950 dark:via-blue-950 dark:to-purple-950">
      <ChatHeader
        mode={mode}
        onModeChange={handleModeChange}
        canSwitchMode={canSwitchMode}
        onClearChat={handleClearChat}
      />

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="text-center py-16 animate-fade-in">
              {/* Icon */}
              <div className="inline-flex items-center justify-center w-20 h-20 mb-6 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl shadow-lg">
                <svg
                  className="w-10 h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                  />
                </svg>
              </div>

              {/* Welcome text */}
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-3 leading-tight">
                Welcome to IR4LLM
              </h2>

              <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
                {mode === 'simple'
                  ? 'Start chatting with AI assistant'
                  : 'Enter your task to create an IR4LLM execution plan'}
              </p>

              {/* Feature cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 transition-all duration-200 hover:shadow-md hover:scale-105">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">AI Powered</h3>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Advanced language models for intelligent responses
                  </p>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 transition-all duration-200 hover:shadow-md hover:scale-105">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">Smart Tasks</h3>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Structured planning and execution for complex tasks
                  </p>
                </div>
              </div>

              <div className="mt-8 text-sm text-gray-500 dark:text-gray-500">
                {mode === 'simple'
                  ? 'Simple Chat mode provides direct AI responses'
                  : 'IR4LLM mode creates structured execution plans'}
              </div>
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <ChatInput
        disabled={isStreaming}
        onSend={handleSendMessage}
        placeholder={mode === 'simple' ? 'Type your message...' : 'Enter your task description...'}
      />
    </div>
  )
}
