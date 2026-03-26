/**
 * MarkdownRenderer Component - Advanced markdown rendering with syntax highlighting
 */

"use client"

import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeHighlight from 'rehype-highlight'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import rehypeKatex from 'rehype-katex'
import { CodeBlock } from './CodeBlock'
import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github.css'

interface MarkdownRendererProps {
  content: string
  className?: string
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose prose-sm dark:prose-invert max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeHighlight, rehypeRaw, rehypeSlug, rehypeKatex]}
        components={{
          // Code blocks with syntax highlighting
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || '')
            const language = match ? match[1] : 'text'

            return !inline ? (
              <CodeBlock language={language} code={String(children).replace(/\n$/, '')} />
            ) : (
              <code
                className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-sm font-mono text-blue-600 dark:text-blue-400 before:content-[''] after:content-['']"
                {...props}
              >
                {children}
              </code>
            )
          },

          // Headings with better typography
          h1({ children }) {
            return (
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-6 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                {children}
              </h1>
            )
          },
          h2({ children }) {
            return (
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mt-5 mb-2.5 pb-1.5 border-b border-gray-200 dark:border-gray-700">
                {children}
              </h2>
            )
          },
          h3({ children }) {
            return (
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mt-4 mb-2">
                {children}
              </h3>
            )
          },
          h4({ children }) {
            return (
              <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100 mt-3 mb-1.5">
                {children}
              </h4>
            )
          },

          // Paragraphs with better spacing
          p({ children }) {
            // Check if children contain block-level elements (which can't be inside <p>)
            const hasBlockElement = React.Children.toArray(children).some((child: any) => {
              if (React.isValidElement(child)) {
                return ['div', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'ul', 'ol', 'table', 'hr', 'img'].includes(child.type)
              }
              return false
            })

            // If children contain block elements, render without <p> wrapper
            if (hasBlockElement) {
              return <>{children}</>
            }

            return <p className="mb-3 leading-relaxed text-gray-700 dark:text-gray-300">{children}</p>
          },

          // Links with better styling
          a({ href, children }) {
            return (
              <a
                href={href}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline underline-offset-2 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            )
          },

          // Lists with better styling
          ul({ children }) {
            return (
              <ul className="list-disc list-inside mb-3 space-y-1 text-gray-700 dark:text-gray-300">
                {children}
              </ul>
            )
          },
          ol({ children }) {
            return (
              <ol className="list-decimal list-inside mb-3 space-y-1 text-gray-700 dark:text-gray-300">
                {children}
              </ol>
            )
          },
          li({ children }) {
            return <li className="pl-1">{children}</li>
          },

          // Blockquotes with better styling
          blockquote({ children }) {
            return (
              <blockquote className="border-l-4 border-blue-500 dark:border-blue-400 pl-4 py-2 my-3 bg-blue-50 dark:bg-blue-900/10 rounded-r-md italic text-gray-700 dark:text-gray-300">
                {children}
              </blockquote>
            )
          },

          // Tables with better styling
          table({ children }) {
            return (
              <div className="overflow-x-auto my-4 rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  {children}
                </table>
              </div>
            )
          },
          thead({ children }) {
            return (
              <thead className="bg-gray-50 dark:bg-gray-800">
                {children}
              </thead>
            )
          },
          tbody({ children }) {
            return (
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {children}
              </tbody>
            )
          },
          tr({ children }) {
            return (
              <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                {children}
              </tr>
            )
          },
          th({ children }) {
            return (
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wider">
                {children}
              </th>
            )
          },
          td({ children }) {
            return (
              <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                {children}
              </td>
            )
          },

          // Horizontal rule with better styling
          hr() {
            return (
              <hr className="my-6 border-gray-200 dark:border-gray-700" />
            )
          },

          // Strong/bold text
          strong({ children }) {
            return (
              <strong className="font-semibold text-gray-900 dark:text-gray-100">
                {children}
              </strong>
            )
          },

          // Italic text
          em({ children }) {
            return (
              <em className="italic text-gray-700 dark:text-gray-300">
                {children}
              </em>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
