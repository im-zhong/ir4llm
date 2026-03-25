/**
 * MessageBubble Component - Display individual messages with modern styling
 */

"use client"

import React from 'react'
import { Copy, Check } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  isStreaming?: boolean
}

interface MessageBubbleProps {
  message: ChatMessage
  onCopy?: (content: string) => void
}

export function MessageBubble({ message, onCopy }: MessageBubbleProps) {
  const [copied, setCopied] = React.useState(false)
  const isUser = message.role === 'user'

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    onCopy?.(message.content)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className={`flex gap-4 mb-5 ${isUser ? 'animate-slide-right' : 'animate-slide-left'}`}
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
      <div className={`flex-1 max-w-[80%] ${isUser ? 'flex justify-end' : ''}`}>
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
              {message.isStreaming && (
                <div className="inline-flex gap-1 ml-2">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="inline-block w-2 h-2 bg-white/60 rounded-full"
                      style={{
                        animation: 'pulse-dot 1.4s ease-in-out infinite',
                        animationDelay: `${i * 0.2}s`
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, className, children, ...props }: any) {
                    const inline = (props as any).inline || className?.includes('language-') === false
                    return inline ? (
                      <code
                        className="bg-gray-100 dark:bg-gray-900 px-2 py-0.5 rounded text-sm font-medium"
                        {...props}
                      >
                        {children}
                      </code>
                    ) : (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    )
                  },
                  pre({ children }) {
                    return (
                      <div className="relative group my-3">
                        <button
                          onClick={handleCopy}
                          className="absolute top-2 right-2 p-2 bg-gray-900 dark:bg-gray-950 hover:bg-gray-800 dark:hover:bg-gray-900 rounded-lg text-white text-xs opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105 shadow-sm"
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        {children}
                      </div>
                    )
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
              {message.isStreaming && (
                <div className="inline-flex gap-1 ml-2">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="inline-block w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full"
                      style={{
                        animation: 'pulse-dot 1.4s ease-in-out infinite',
                        animationDelay: `${i * 0.2}s`
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Timestamp */}
        <p className={`text-xs mt-1 ${isUser ? 'text-blue-400' : 'text-gray-400 dark:text-gray-500'}`}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}
