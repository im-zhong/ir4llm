/**
 * ChatInput Component - Modern input field for user messages
 */

"use client"

import React, { useRef, useEffect, useState, useCallback } from 'react'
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
  const [charCount, setCharCount] = useState(0)
  const [isFocused, setIsFocused] = useState(false)

  const MAX_CHARS = 4000

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Handle Cmd/Ctrl + Enter to send
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      const content = textareaRef.current?.value.trim()
      if (content && !disabled && charCount <= MAX_CHARS) {
        onSend(content)
        if (textareaRef.current) {
          textareaRef.current.value = ''
          textareaRef.current.style.height = 'auto'
          setCharCount(0)
        }
      }
      return
    }

    // Handle Enter (without Shift) to send
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const content = textareaRef.current?.value.trim()
      if (content && !disabled && charCount <= MAX_CHARS) {
        onSend(content)
        if (textareaRef.current) {
          textareaRef.current.value = ''
          textareaRef.current.style.height = 'auto'
          setCharCount(0)
        }
      }
    }
  }, [disabled, onSend, charCount])

  const handleInput = useCallback(() => {
    const textarea = textareaRef.current
    if (textarea) {
      const content = textarea.value
      setCharCount(content.length)

      // Auto-resize with smooth transition
      const currentHeight = parseInt(textarea.style.height || 'auto')
      const newHeight = Math.min(textarea.scrollHeight, 200)

      if (currentHeight !== newHeight) {
        textarea.style.transition = 'height 0.2s ease-out'
        textarea.style.height = 'auto'
        textarea.offsetHeight // Trigger reflow
        textarea.style.height = newHeight + 'px'
      }
    }
  }, [])

  const handleClick = useCallback(() => {
    const content = textareaRef.current?.value.trim()
    if (content && !disabled && charCount <= MAX_CHARS) {
      onSend(content)
      if (textareaRef.current) {
        textareaRef.current.value = ''
        textareaRef.current.style.height = 'auto'
        setCharCount(0)
      }
    }
  }, [disabled, onSend, charCount])

  const isNearLimit = charCount > MAX_CHARS * 0.9
  const isOverLimit = charCount > MAX_CHARS

  return (
    <div className="flex flex-col gap-2 bg-gray-50/50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm transition-all duration-200">
      <div className="flex gap-3 p-1">
        <Textarea
          ref={textareaRef}
          disabled={disabled}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className={`flex-1 min-h-[52px] max-h-[200px] resize-none bg-transparent border-0 focus:ring-0 focus:shadow-none transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 text-base leading-relaxed ${
            isFocused ? 'placeholder-gray-300 dark:placeholder-gray-600' : ''
          }`}
          rows={1}
          maxLength={MAX_CHARS + 100} // Allow slight overshoot for better UX
        />
        <Button
          onClick={handleClick}
          disabled={disabled || !textareaRef.current?.value.trim() || isOverLimit}
          className={`h-[52px] w-[52px] p-0 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 hover:shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-md ${
            isOverLimit ? 'from-red-500 to-red-600' : ''
          }`}
          aria-label="Send message"
        >
          {disabled ? (
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </Button>
      </div>

      {/* Character count indicator */}
      <div className="px-3 pb-2 flex items-center justify-between">
        <div className="text-xs text-gray-400 dark:text-gray-500">
          <span className={isOverLimit ? 'text-red-500 font-medium' : ''}>
            {charCount}
          </span>
          /{MAX_CHARS}
          {isOverLimit && <span className="ml-2 text-red-500"> (Too long!)</span>}
        </div>
        <div className="text-xs text-gray-400 dark:text-gray-500">
          Press <kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs font-mono">Enter</kbd> to send, <kbd className="px-1.5 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs font-mono">Shift+Enter</kbd> for new line
        </div>
      </div>
    </div>
  )
}
