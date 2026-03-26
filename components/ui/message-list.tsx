"use client"

import * as React from "react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { MessageBubble, type ChatMessage } from "@/components/ui/message-bubble"

interface MessageListProps {
  messages: ChatMessage[]
  onCopy?: (content: string) => void
  onRegenerate?: (messageId: string) => void
  onRate?: (messageId: string, rating: "up" | "down") => void
  className?: string
  autoScroll?: boolean
}

export function MessageList({
  messages,
  onCopy,
  onRegenerate,
  onRate,
  className,
  autoScroll = true,
}: MessageListProps) {
  const scrollAreaRef = React.useRef<HTMLDivElement>(null)
  const [isNearBottom, setIsNearBottom] = React.useState(true)
  const lastMessageCount = React.useRef(messages.length)

  React.useEffect(() => {
    if (autoScroll && messages.length > lastMessageCount.current) {
      scrollToBottom()
    }
    lastMessageCount.current = messages.length
  }, [messages.length, autoScroll])

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (viewport) {
        viewport.scrollTo({
          top: viewport.scrollHeight,
          behavior: "smooth",
        })
      }
    }
  }

  const handleScroll = () => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (viewport) {
        const { scrollTop, scrollHeight, clientHeight } = viewport
        const distanceFromBottom = scrollHeight - scrollTop - clientHeight
        setIsNearBottom(distanceFromBottom < 100)
      }
    }
  }

  const canAutoScroll = autoScroll && isNearBottom

  if (messages.length === 0) {
    return (
      <div
        className={cn(
          "flex-1 flex items-center justify-center p-8",
          className
        )}
      >
        <div className="text-center space-y-2">
          <p className="text-lg font-medium">No messages yet</p>
          <p className="text-sm text-muted-foreground">
            Start a conversation to begin
          </p>
        </div>
      </div>
    )
  }

  return (
    <ScrollArea
      ref={scrollAreaRef}
      className={cn("h-full", className)}
      onScroll={handleScroll}
    >
      <div className="p-4 space-y-1">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onCopy={onCopy}
            onRegenerate={onRegenerate}
            onRate={onRate}
          />
        ))}
      </div>
    </ScrollArea>
  )
}
