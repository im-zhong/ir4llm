/**
 * MessageBubble Component - Display individual messages with modern styling
 */

"use client"

import React from 'react'
import { MarkdownRenderer } from './MarkdownRenderer'
import { StreamingIndicator } from './StreamingIndicator'
import { MessageActions } from './MessageActions'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean
  status?: 'sent' | 'delivered' | 'read' | 'error' | 'streaming'
  rating?: 'up' | 'down' | null
  error?: string
}

interface MessageBubbleProps {
  message: ChatMessage
  onCopy?: (content: string) => void
  onRegenerate?: (messageId: string) => void
  onRate?: (messageId: string, rating: 'up' | 'down') => void
}

export function MessageBubble({ message, onCopy, onRegenerate, onRate }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date()
    const diff = now.getTime() - timestamp.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return timestamp.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  return (
    <div
      className={`flex gap-4 mb-5 group ${isUser ? 'animate-slide-right' : 'animate-slide-left'}`}
    >
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-gray-700 ${
          isUser
            ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
            : 'bg-gradient-to-br from-orange-500 to-red-500 text-white'
        }`}
      >
        {isUser ? (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        )}
      </div>

      {/* Message Content */}
      <div className={`flex-1 max-w-[85%] ${isUser ? 'flex justify-end' : ''}`}>
        <div
          className={`rounded-2xl px-5 py-3 shadow-sm ${
            isUser
              ? 'bg-gradient-to-br from-blue-500 to-blue-600 rounded-tr-2xl rounded-br-xl text-white shadow-md'
              : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700'
          }`}
        >
          {/* Content */}
          {isUser ? (
            <div className="relative">
              <p className="text-sm font-medium whitespace-pre-wrap leading-relaxed">
                {message.content}
              </p>
              <StreamingIndicator isStreaming={message.isStreaming} context="typing" role="user" />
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
        <div className={`flex items-center gap-2 mt-1 ${isUser ? 'justify-end' : ''}`}>
          <p className={`text-xs ${isUser ? 'text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}>
            {formatTimestamp(message.timestamp)}
          </p>

          {/* Status Indicator */}
          {message.status && !isUser && (
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {message.status === 'sent' && 'Sent'}
              {message.status === 'delivered' && 'Delivered'}
              {message.status === 'read' && 'Read'}
              {message.status === 'error' && (
                <span className="text-red-500">Error: {message.error}</span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
