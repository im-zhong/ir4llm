/**
 * ChatInput Component - Modern input field for user messages
 */

"use client"

import React, { useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'

interface ChatInputProps {
  disabled?: boolean
  onSend: (message: string) => void
  placeholder?: string
}

export function ChatInput({
  disabled = false,
  onSend,
  placeholder = 'Type your message...'
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const content = textareaRef.current?.value.trim()
      if (content && !disabled) {
        onSend(content)
        if (textareaRef.current) {
          textareaRef.current.value = ''
          // Reset height
          textareaRef.current.style.height = 'auto'
        }
      }
    }
  }

  const handleInput = () => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px'
    }
  }

  const handleClick = () => {
    const content = textareaRef.current?.value.trim()
    if (content && !disabled) {
      onSend(content)
      if (textareaRef.current) {
        textareaRef.current.value = ''
        // Reset height
        textareaRef.current.style.height = 'auto'
      }
    }
  }

  return (
    <div className="flex gap-3 p-4 bg-gray-50/50 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700 shadow-sm">
      <Textarea
        ref={textareaRef}
        disabled={disabled}
        onKeyDown={handleKeyDown}
        onInput={handleInput}
        placeholder={placeholder}
        className="flex-1 min-h-[52px] max-h-[200px] resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 rounded-xl text-base leading-relaxed"
        rows={1}
      />
      <Button
        onClick={handleClick}
        disabled={disabled || !textareaRef.current?.value.trim()}
        className="h-[52px] w-[52px] p-0 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-md"
      >
        {disabled ? (
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          <Send className="w-5 h-5" />
        )}
      </Button>
    </div>
  )
}
