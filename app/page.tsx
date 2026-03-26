"use client"

import * as React from "react"
import { MessageBubble, type ChatMessage } from "@/components/ui/message-bubble"
import { MessageList } from "@/components/ui/message-list"
// Temporarily removed ChatInput due to build issues
// import { ChatInput } from "@/components/ui/chat-input"
import { EmptyState } from "@/components/ui/empty-state"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Card, CardContent } from "@/components/ui/card"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MessageSquare, Zap, Settings, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

type ChatMode = "simple" | "ir4llm"
type PlanType = "linear" | "graph"

export default function Home() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [mode, setMode] = React.useState<ChatMode>("simple")
  const [planType, setPlanType] = React.useState<PlanType>("graph")
  const [isStreaming, setIsStreaming] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [showSettings, setShowSettings] = React.useState(false)
  const [apiKey, setApiKey] = React.useState("")
  const messagesEndRef = React.useRef<HTMLDivElement>(null)
  const [inputValue, setInputValue] = React.useState("")
  const handleChatInputChange = (value: string) => {
    // ChatInput change handler - currently unused
  }

  // Load chat history and settings on mount
  React.useEffect(() => {
    loadChatHistory()
    loadSettings()
  }, [])

  // Save chat history after each message update
  React.useEffect(() => {
    if (messages.length > 0) {
      saveChatHistory()
    }
  }, [messages])

  // Auto-scroll to bottom when new messages arrive
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const loadChatHistory = () => {
    try {
      const saved = localStorage.getItem("ir4llm-chat-history")
      if (saved) {
        const parsed = JSON.parse(saved)
        setMessages(
          parsed.map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp),
          }))
        )
      }
    } catch (error) {
      console.error("Error loading chat history:", error)
    }
  }

  const saveChatHistory = () => {
    try {
      const history = messages.slice(-100) // Keep last 100 messages
      localStorage.setItem("ir4llm-chat-history", JSON.stringify(history))
    } catch (error) {
      console.error("Error saving chat history:", error)
    }
  }

  const loadSettings = () => {
    try {
      const savedMode = localStorage.getItem("ir4llm-chat-mode")
      if (savedMode && (savedMode === "simple" || savedMode === "ir4llm")) {
        setMode(savedMode as ChatMode)
      }
      const savedApiKey = localStorage.getItem("ir4llm-api-key")
      if (savedApiKey) {
        setApiKey(savedApiKey)
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    }
  }

  const saveSettings = () => {
    try {
      localStorage.setItem("ir4llm-chat-mode", mode)
      if (apiKey) {
        localStorage.setItem("ir4llm-api-key", apiKey)
      }
    } catch (error) {
      console.error("Error saving settings:", error)
    }
  }

  const handleSendMessage = async (content: string) => {
    setError(null)

    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, userMessage])

    if (mode === "simple") {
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
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isStreaming: true,
    }
    setMessages((prev) => [...prev, assistantMessage])

    try {
      const messagesToSend = messages
        .filter((m) => m.content.trim() !== "")
        .map((m) => ({ role: m.role, content: m.content }))
      messagesToSend.push({ role: "user", content })

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: messagesToSend }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response from chat API")
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        let fullContent = ""
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split("\n")

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6)
              if (data === "[DONE]") continue

              try {
                const parsed = JSON.parse(data)
                if (parsed.chunk) {
                  fullContent += parsed.chunk
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, content: fullContent }
                        : m
                    )
                  )
                } else if (parsed.error) {
                  throw new Error(parsed.error)
                }
              } catch (e) {
                console.error("Error parsing SSE data:", e)
              }
            }
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMessage.id ? { ...m, isStreaming: false } : m
        )
      )
    } catch (error) {
      console.error("Error in simple chat:", error)
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error"
      setError(errorMessage)
      setMessages((prev) =>
        prev.map((m) =>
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
      const createResponse = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_input: content,
          constraints: { plan_type: planType },
        }),
      })

      if (!createResponse.ok) {
        throw new Error("Failed to create task")
      }

      const createData = await createResponse.json()
      const taskId = createData.task_id

      // Add assistant message showing plan generation
      const planMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `Creating task and generating plan...\n\nTask ID: ${taskId}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, planMessage])

      // Run task
      const runResponse = await fetch(`/api/tasks/${taskId}/run`, {
        method: "POST",
      })

      if (!runResponse.ok) {
        throw new Error("Failed to run task")
      }

      // Stream events
      const streamResponse = await fetch(`/api/tasks/${taskId}/stream`)
      if (!streamResponse.ok) {
        throw new Error("Failed to stream task events")
      }

      const reader = streamResponse.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        let eventContent = ""
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split("\n")

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6)
              if (data === "[DONE]") continue

              try {
                const event = JSON.parse(data)
                const eventText = formatEvent(event)
                eventContent += eventText

                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === planMessage.id
                      ? { ...m, content: eventContent }
                      : m
                  )
                )
              } catch (e) {
                console.error("Error parsing event:", e)
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Error in IR4LLM mode:", error)
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error"
      setError(errorMessage)
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          role: "assistant",
          content: `Error: ${errorMessage}`,
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsStreaming(false)
    }
  }

  const formatEvent = (event: any): string => {
    const eventType = event.event_type || "unknown"
    const payload = event.payload || {}
    const data = payload.data || {}

    switch (eventType) {
      case "PLAN_COMPILED":
        if (data.plan_type === "graph") {
          return `\n\n**Graph Compiled:**\n- Nodes: ${data.nodes_count}\n- Edges: ${data.edges_count}\n- Plan Type: ${data.plan_type}\n`
        }
        return `\n\n**Plan Compiled:**\n- Steps: ${data.steps_count}\n- Plan Type: ${data.plan_type}\n`
      case "STEP_STARTED":
        return `\n\n**Step Started:** ${data.node_id}\nType: ${data.data?.type}\n`
      case "STEP_COMPLETED":
        return `\n\n**Step Completed:** ${data.node_id}\n`
      case "TASK_COMPLETED":
        return `\n\n**Task Completed Successfully** ✅\n\n${JSON.stringify(data.result, null, 2)}`
      case "TASK_FAILED":
        return `\n\n**Task Failed** ❌\n\`\`\`\n${data.error || "Unknown error"}\n\`\`\`\n`
      default:
        return `\n\n**Event:** ${eventType}\n\`\`\`\n${JSON.stringify(event, null, 2)}\n\`\`\`\n`
    }
  }

  const handleClearChat = () => {
    setMessages([])
    setError(null)
    localStorage.removeItem("ir4llm-chat-history")
  }

  const handleCopyMessage = (content: string) => {
    console.log("Message copied:", content)
  }

  const handleRegenerateMessage = async (messageId: string) => {
    const messageIndex = messages.findIndex((m) => m.id === messageId)
    if (messageIndex === -1 || messageIndex === 0) return

    const userMessage = messages[messageIndex - 1]
    if (!userMessage || userMessage.role !== "user") return

    const newMessages = messages.slice(0, messageIndex)
    setMessages(newMessages)

    if (mode === "simple") {
      await handleSimpleChat(userMessage.content)
    } else {
      await handleIR4LLMChat(userMessage.content)
    }
  }

  const handleSend = () => {
    const trimmed = inputValue.trim()
    if (trimmed && !isStreaming) {
      handleSendMessage(trimmed)
      setInputValue("")
    }
  }

  const handleRateMessage = (messageId: string, rating: "up" | "down") => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, rating } : m))
    )
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50 dark:from-gray-950 dark:via-blue-950 dark:to-purple-950">
      {/* Header */}
      <div className="shrink-0">
        <header className="border-b bg-background/50 backdrop-blur-sm">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-500">
                <MessageSquare className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="font-semibold">IR4LLM</h1>
                <p className="text-xs text-muted-foreground">
                  Structured LLM Execution
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearChat}
                disabled={isStreaming}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(true)}
              >
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Mode Tabs */}
          <div className="px-4 pb-3">
            <Tabs
              value={mode}
              onValueChange={(value) => {
                setMode(value as ChatMode)
                saveSettings()
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="simple" disabled={isStreaming}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Simple Chat
                </TabsTrigger>
                <TabsTrigger value="ir4llm" disabled={isStreaming}>
                  <Zap className="h-4 w-4 mr-2" />
                  IR4LLM
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </header>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-hidden">
        {messages.length === 0 ? (
          <ScrollArea className="h-full">
            <div className="flex h-full items-center justify-center p-8">
              <div className="max-w-2xl text-center space-y-6">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-500 shadow-lg">
                  <MessageSquare className="h-10 w-10 text-white" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-3xl font-bold leading-tight">
                    Welcome to IR4LLM
                  </h2>
                  <p className="text-lg text-muted-foreground max-w-md mx-auto leading-relaxed">
                    {mode === "simple"
                      ? "Start chatting with AI assistant"
                      : "Enter your task to create an IR4LLM execution plan"}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Zap className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="font-semibold">AI Powered</h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Advanced language models for intelligent responses
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Settings className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="font-semibold">Smart Tasks</h3>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Structured planning and execution for complex tasks
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </ScrollArea>
        ) : (
          <MessageList
            messages={messages}
            onCopy={handleCopyMessage}
            onRegenerate={handleRegenerateMessage}
            onRate={handleRateMessage}
          />
        )}
      </div>

      {/* Input Area */}
      <div className="shrink-0">
        <div className="border-t bg-background/50 backdrop-blur-sm p-4">
          <div className="max-w-4xl mx-auto space-y-3">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {mode === "ir4llm" && (
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium">Plan Type:</label>
                <Select
                  value={planType}
                  onValueChange={(value) => setPlanType(value as PlanType)}
                  disabled={isStreaming}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linear">
                      Linear - Step-by-step execution
                    </SelectItem>
                    <SelectItem value="graph">
                      Graph - Advanced control flow
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-2">
              <Textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isStreaming}
                placeholder={
                  mode === "simple"
                    ? "Type your message..."
                    : "Enter your task description..."
                }
                rows={1}
                className="min-h-[48px] resize-none overflow-hidden"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
              />
              <Button
                onClick={handleSend}
                disabled={isStreaming || !inputValue.trim()}
              >
                Send
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Sheet */}
      <Sheet open={showSettings} onOpenChange={setShowSettings}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Settings</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">API Key</label>
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your API key"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Chat Mode</label>
              <Select
                value={mode}
                onValueChange={(value) => {
                  setMode(value as ChatMode)
                  saveSettings()
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="simple">Simple Chat</SelectItem>
                  <SelectItem value="ir4llm">IR4LLM</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => setShowSettings(false)} className="w-full">
              Save Settings
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
