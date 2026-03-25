/**
 * ChatHeader Component - Modern header with navigation and controls
 */

"use client"

import React from 'react'
import { useRouter } from 'next/navigation'
import { Home, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ModeToggle, ChatMode } from './ModeToggle'

interface ChatHeaderProps {
  mode: ChatMode
  onModeChange: (mode: ChatMode) => void
  canSwitchMode: boolean
  onClearChat: () => void
}

export function ChatHeader({
  mode,
  onModeChange,
  canSwitchMode,
  onClearChat
}: ChatHeaderProps) {
  const router = useRouter()

  return (
    <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10 shadow-sm">
      <div className="max-w-4xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <Home className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent leading-tight">
                IR4LLM
              </h1>
              <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                Information Retrieval via LLM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ModeToggle
              mode={mode}
              onModeChange={onModeChange}
              disabled={!canSwitchMode}
            />

            <Button
              variant="outline"
              size="sm"
              onClick={onClearChat}
              className="flex items-center gap-2 border-gray-200 dark:border-gray-700 hover:bg-red-50 dark:hover:bg-red-950/20 hover:border-red-200 dark:hover:border-red-900 hover:text-red-700 dark:hover:text-red-400 transition-all duration-200 rounded-xl"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Clear</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/dashboard')}
              className="hidden sm:flex border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200 rounded-xl"
            >
              Dashboard
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
