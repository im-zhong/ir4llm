/**
 * CodeBlock Component - Syntax-highlighted code blocks
 */

"use client"

import React, { useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react'

interface CodeBlockProps {
  language?: string
  code: string
  showLineNumbers?: boolean
}

export function CodeBlock({
  language = 'text',
  code,
  showLineNumbers = false
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [lineNumbersEnabled, setLineNumbersEnabled] = useState(showLineNumbers)

  const isDarkMode = typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleLineNumbers = () => {
    setLineNumbersEnabled(!lineNumbersEnabled)
  }

  // Check if code is long enough to need expand/collapse
  const lines = code.split('\n')
  const isLongCode = lines.length > 30
  const displayCode = isLongCode && !isExpanded ? lines.slice(0, 30).join('\n') + '\n...' : code

  return (
    <div className="relative group rounded-lg overflow-hidden my-4">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-100 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
            {language}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Line Numbers Toggle */}
          <button
            onClick={toggleLineNumbers}
            className="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
            title={lineNumbersEnabled ? 'Hide line numbers' : 'Show line numbers'}
          >
            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
              #{lineNumbersEnabled ? '' : ''}
            </span>
          </button>

          {/* Expand/Collapse Toggle */}
          {isLongCode && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              )}
            </button>
          )}

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
            title={copied ? 'Copied!' : 'Copy code'}
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
            ) : (
              <Copy className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            )}
          </button>
        </div>
      </div>

      {/* Code Content */}
      <div className={isLongCode && !isExpanded ? 'max-h-[400px] overflow-hidden' : 'overflow-x-auto'}>
        <SyntaxHighlighter
          language={language}
          style={isDarkMode ? vscDarkPlus : vs}
          showLineNumbers={lineNumbersEnabled}
          customStyle={{
            margin: 0,
            padding: '1rem',
            fontSize: '0.875rem',
            lineHeight: '1.6',
            borderRadius: '0 0 0.5rem 0.5rem',
          }}
          codeTagProps={{
            style: {
              fontFamily: 'var(--font-mono), ui-monospace, monospace',
            }
          }}
        >
          {displayCode}
        </SyntaxHighlighter>
      </div>
    </div>
  )
}
