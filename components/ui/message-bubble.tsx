"use client"

import * as React from "react"
import { User, Bot } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import { StreamingIndicator } from "@/components/StreamingIndicator"

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isStreaming?: boolean
  status?: "sent" | "delivered" | "read" | "error" | "streaming"
  rating?: "up" | "down" | null
  error?: string
}

interface MessageBubbleProps {
  message: ChatMessage
  onCopy?: (content: string) => void
  onRegenerate?: (messageId: string) => void
  onRate?: (messageId: string, rating: "up" | "down") => void
}

export function MessageBubble({
  message,
  onCopy,
  onRegenerate,
  onRate,
}: MessageBubbleProps) {
  const isUser = message.role === "user"

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date()
    const diff = now.getTime() - timestamp.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return "Just now"
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return timestamp.toLocaleDateString([], { month: "short", day: "numeric" })
  }

  return (
    <div
      className={cn(
        "flex gap-4 mb-5 group",
        isUser ? "animate-slide-right" : "animate-slide-left"
      )}
    >
      {/* Avatar */}
      <Avatar className="flex-shrink-0 w-9 h-9">
        <AvatarFallback
          className={cn(
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-gradient-to-br from-orange-500 to-red-500 text-white"
          )}
        >
          {isUser ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
        </AvatarFallback>
      </Avatar>

      {/* Message Content */}
      <div className={cn("flex-1 max-w-[85%]", isUser && "flex justify-end")}>
        <div
          className={cn(
            "rounded-2xl px-5 py-3 shadow-sm",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-2xl rounded-br-xl shadow-md"
              : "bg-background border"
          )}
        >
          {/* Content */}
          {isUser ? (
            <div className="relative">
              <p className="text-sm font-medium whitespace-pre-wrap leading-relaxed">
                {message.content}
              </p>
              <StreamingIndicator
                isStreaming={message.isStreaming}
                context="typing"
                role="user"
              />
            </div>
          ) : (
            <div>
              <MarkdownRenderer content={message.content} />
              <StreamingIndicator
                isStreaming={message.isStreaming}
                context="generating"
                role="assistant"
              />
              <MessageActions
                message={message}
                onCopy={onCopy}
                onRegenerate={onRegenerate}
                onRate={onRate}
              />
            </div>
          )}
        </div>

        {/* Timestamp and Status */}
        <div className={cn("flex items-center gap-2 mt-1", isUser && "justify-end")}>
          <p className={cn("text-xs", isUser ? "text-primary/80" : "text-muted-foreground")}>
            {formatTimestamp(message.timestamp)}
          </p>

          {/* Status Indicator */}
          {message.status && !isUser && (
            <span className="text-xs text-muted-foreground">
              {message.status === "sent" && "Sent"}
              {message.status === "delivered" && "Delivered"}
              {message.status === "read" && "Read"}
              {message.status === "error" && (
                <span className="text-destructive">Error: {message.error}</span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

interface MessageActionsProps {
  message: ChatMessage
  onCopy?: (content: string) => void
  onRegenerate?: (messageId: string) => void
  onRate?: (messageId: string, rating: "up" | "down") => void
}

function MessageActions({
  message,
  onCopy,
  onRegenerate,
  onRate,
}: MessageActionsProps) {
  const [copied, setCopied] = React.useState(false)

  const handleCopy = async () => {
    if (onCopy) {
      onCopy(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="flex items-center gap-2 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        className="h-8 px-2"
      >
        {copied ? "Copied!" : "Copy"}
      </Button>
      {onRegenerate && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRegenerate(message.id)}
          className="h-8 px-2"
        >
          Regenerate
        </Button>
      )}
      {onRate && (
        <>
          <Button
            variant={message.rating === "up" ? "default" : "ghost"}
            size="sm"
            onClick={() => onRate(message.id, "up")}
            className="h-8 px-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </Button>
          <Button
            variant={message.rating === "down" ? "default" : "ghost"}
            size="sm"
            onClick={() => onRate(message.id, "down")}
            className="h-8 px-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </Button>
        </>
      )}
    </div>
  )
}
