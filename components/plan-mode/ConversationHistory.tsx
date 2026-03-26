/**
 * ConversationHistory - Displays conversation with assistant messages and user answers.
 */

import React, { useEffect, useRef } from "react";
import type { ConversationMessage } from "@/lib/models";

interface ConversationHistoryProps {
  messages: ConversationMessage[];
}

export default function ConversationHistory({ messages }: ConversationHistoryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="h-full overflow-y-auto space-y-4" ref={scrollRef}>
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
          <p>Start the conversation by entering your goal</p>
        </div>
      ) : (
        messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-4 ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100"
              }`}
            >
              <div className="text-sm mb-2 opacity-70">
                {message.role === "user" ? "You" : "Assistant"} •{" "}
                {new Date(message.timestamp).toLocaleTimeString()}
              </div>

              {message.question && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-md p-3 mb-3">
                  <div className="font-medium text-blue-900 dark:text-blue-300 mb-2">
                    {message.question.type.charAt(0).toUpperCase() + message.question.type.slice(1)} Question:
                  </div>
                  <div className="text-sm">{message.question.question}</div>
                  {message.question.options && (
                    <div className="mt-2 space-y-1">
                      {message.question.options.map((opt, i) => (
                        <div key={i} className="text-sm opacity-80">
                          {i + 1}. {opt}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="whitespace-pre-wrap">{message.content}</div>

              {message.answer && (
                <div className="mt-3 pt-3 border-t border-blue-500/30">
                  <div className="font-medium">Your answer:</div>
                  <div className="mt-1 text-sm opacity-90">
                    {Array.isArray(message.answer.answer)
                      ? message.answer.answer.join(", ")
                      : String(message.answer.answer)}
                  </div>
                </div>
              )}

              {message.graph_update && (
                <div className="mt-3 pt-3 border-t border-gray-300 dark:border-gray-600">
                  <div className="flex items-center gap-2 text-sm">
                    <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="font-medium">Graph updated</span>
                  </div>
                  <div className="mt-1 text-sm opacity-80">
                    {message.graph_update.type}: {message.graph_update.affected_ids.length} node(s) affected
                  </div>
                  <div className="mt-1 text-sm opacity-60">
                    {message.graph_update.description}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
