/**
 * StreamingIndicator Component - Advanced streaming animation with context-aware text
 */

"use client"

import React, { useEffect, useState } from 'react'

interface StreamingIndicatorProps {
  isStreaming?: boolean
  context?: 'thinking' | 'generating' | 'typing' | 'processing'
  role?: 'user' | 'assistant'
}

export function StreamingIndicator({
  isStreaming = false,
  context = 'generating',
  role = 'assistant'
}: StreamingIndicatorProps) {
  const [showText, setShowText] = useState(false)

  useEffect(() => {
    setShowText(isStreaming)
  }, [isStreaming])

  const getContextText = () => {
    switch (context) {
      case 'thinking':
        return 'Thinking...'
      case 'generating':
        return 'Generating...'
      case 'typing':
        return 'Typing...'
      case 'processing':
        return 'Processing...'
      default:
        return 'Generating...'
    }
  }

  const getWaveColor = () => {
    return role === 'user'
      ? 'bg-white/80'
      : 'bg-gray-400 dark:bg-gray-500'
  }

  if (!isStreaming) {
    return null
  }

  return (
    <div className="inline-flex items-center gap-2 ml-2 animate-fade-in">
      {/* Wave Animation */}
      <div className="flex items-center gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`inline-block w-1.5 h-4 ${getWaveColor()} rounded-full`}
            style={{
              animation: `wave 1.2s ease-in-out infinite`,
              animationDelay: `${i * 0.1}s`
            }}
          />
        ))}
      </div>

      {/* Context Text */}
      {showText && (
        <span className={`text-sm font-medium ${role === 'user' ? 'text-white/90' : 'text-gray-500 dark:text-gray-400'}`}>
          {getContextText()}
        </span>
      )}

      {/* Add wave animation to global styles if not already present */}
      <style jsx global>{`
        @keyframes wave {
          0%, 100% {
            transform: scaleY(0.4);
            opacity: 0.3;
          }
          50% {
            transform: scaleY(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  )
}
