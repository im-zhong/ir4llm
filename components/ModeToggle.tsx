/**
 * ModeToggle Component - Modern toggle switch for mode switching (Simple Chat / IR4LLM)
 */

import React from 'react'
import { Zap, MessageSquare, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type ChatMode = 'simple' | 'ir4llm'

interface ModeToggleProps {
  mode: ChatMode
  onModeChange: (mode: ChatMode) => void
  disabled?: boolean
}

export function ModeToggle({ mode, onModeChange, disabled }: ModeToggleProps) {
  return (
    <div className="relative inline-flex items-center bg-gray-100 dark:bg-gray-800 rounded-xl p-1 shadow-inner">
      {/* Sliding indicator background */}
      <div
        className={`absolute h-[calc(100%-8px)] rounded-lg bg-white dark:bg-gray-700 shadow-sm transition-all duration-300 ease-out ${
          mode === 'simple' ? 'left-1 w-[calc(50%-4px)]' : 'right-1 w-[calc(50%-4px)]'
        } ${disabled ? 'opacity-50' : ''}`}
      />

      {/* Info Tooltip */}
      {disabled && (
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 px-3 py-1.5 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap shadow-lg animate-fade-in">
          Cannot switch while task is running
        </div>
      )}

      {/* Simple Chat Button */}
      <button
        onClick={() => !disabled && onModeChange('simple')}
        disabled={disabled}
        className={`relative z-10 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
          mode === 'simple'
            ? 'text-gray-900 dark:text-gray-100'
            : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">Simple Chat</span>
      </button>

      {/* IR4LLM Button */}
      <button
        onClick={() => !disabled && onModeChange('ir4llm')}
        disabled={disabled}
        className={`relative z-10 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
          mode === 'ir4llm'
            ? 'text-gray-900 dark:text-gray-100'
            : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <Zap className="w-4 h-4" />
        <span className="hidden sm:inline">IR4LLM</span>
      </button>
    </div>
  )
}
