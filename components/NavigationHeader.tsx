/**
 * NavigationHeader Component - Shared navigation header for all pages
 */

import React from 'react'
import { useRouter } from 'next/navigation'
import { Home, Network, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface NavigationHeaderProps {
  title?: string
  subtitle?: string
  actions?: React.ReactNode
}

export function NavigationHeader({ title, subtitle, actions }: NavigationHeaderProps) {
  const router = useRouter()

  return (
    <header className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/')}
              className="flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800 p-2 rounded-xl transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <Home className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>
            <div>
              {title ? (
                <>
                  <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h1>
                  {subtitle && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                      {subtitle}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent leading-tight">
                    IR4LLM
                  </h1>
                  <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                    Information Retrieval via LLM
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {actions}

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/dashboard')}
              className="hidden sm:flex items-center gap-2 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-200 rounded-xl"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/graph-demo')}
              className="hidden sm:flex items-center gap-2 border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-950/20 hover:border-blue-200 dark:hover:border-blue-900 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 rounded-xl"
            >
              <Network className="w-4 h-4" />
              <span>Graph</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/plan-mode')}
              className="hidden sm:flex items-center gap-2 border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-950/20 hover:border-purple-200 dark:hover:border-purple-900 hover:text-purple-700 dark:hover:text-purple-400 transition-all duration-200 rounded-xl"
            >
              <Sparkles className="w-4 h-4" />
              <span>Plan</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}
