/**
 * MessageActions Component - Message action buttons with hover reveal
 */

"use client"

import React, { useState } from 'react'
import { Copy, Check, ThumbsUp, ThumbsDown, RefreshCw } from 'lucide-react'

interface MessageActionsProps {
  message: {
    id: string
    role: 'user' | 'assistant'
    content: string
  }
  onCopy?: (content: string) => void
  onRegenerate?: (messageId: string) => void
  onRate?: (messageId: string, rating: 'up' | 'down') => void
}

export function MessageActions({
  message,
  onCopy,
  onRegenerate,
  onRate
}: MessageActionsProps) {
  const [copied, setCopied] = useState(false)
  const [rating, setRating] = useState<'up' | 'down' | null>(null)
  const [isRegenerating, setIsRegenerating] = useState(false)

  const isAssistant = message.role === 'assistant'

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    onCopy?.(message.content)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRate = (newRating: 'up' | 'down') => {
    setRating(newRating === rating ? null : newRating)
    onRate?.(message.id, newRating)
  }

  const handleRegenerate = async () => {
    setIsRegenerating(true)
    try {
      await onRegenerate?.(message.id)
    } finally {
      setIsRegenerating(false)
    }
  }

  return (
    <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
      {/* Copy Button */}
      <button
        onClick={handleCopy}
        className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
        title={copied ? 'Copied!' : 'Copy message'}
        aria-label={copied ? 'Message copied' : 'Copy message'}
      >
        {copied ? (
          <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
        ) : (
          <Copy className="w-4 h-4" />
        )}
      </button>

      {/* Rating Buttons (assistant only) */}
      {isAssistant && (
        <>
          <button
            onClick={() => handleRate('up')}
            className={`p-1.5 rounded-md transition-colors ${
              rating === 'up'
                ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            title="Good response"
            aria-label={rating === 'up' ? 'Good response selected' : 'Mark as good response'}
          >
            <ThumbsUp className="w-4 h-4" />
          </button>

          <button
            onClick={() => handleRate('down')}
            className={`p-1.5 rounded-md transition-colors ${
              rating === 'down'
                ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
            title="Bad response"
            aria-label={rating === 'down' ? 'Bad response selected' : 'Mark as bad response'}
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Regenerate Button (assistant only) */}
      {isAssistant && onRegenerate && (
        <button
          onClick={handleRegenerate}
          disabled={isRegenerating}
          className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          title="Regenerate response"
          aria-label={isRegenerating ? 'Regenerating...' : 'Regenerate response'}
        >
          {isRegenerating ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
        </button>
      )}
    </div>
  )
}
