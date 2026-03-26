/**
 * PlanModeChatInterface - Wrapper combining QuestionRenderer, AnswerInput, and ConversationHistory.
 */

import React, { useState } from "react";
import type { Question, ConversationMessage } from "@/lib/models";
import QuestionRenderer from "./QuestionRenderer";
import AnswerInput from "./AnswerInput";
import ConversationHistory from "./ConversationHistory";

interface PlanModeChatInterfaceProps {
  currentQuestion: Question | null;
  messages: ConversationMessage[];
  onAnswer: (questionId: string, answer: string | string[] | boolean) => Promise<void>;
  onSendMessage: (message: string) => Promise<void>;
  disabled?: boolean;
}

export default function PlanModeChatInterface({
  currentQuestion,
  messages,
  onAnswer,
  onSendMessage,
  disabled = false,
}: PlanModeChatInterfaceProps) {
  const [freeMessage, setFreeMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAnswer = async (answer: string | string[] | boolean) => {
    if (!currentQuestion || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onAnswer(currentQuestion.id, answer);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!freeMessage.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSendMessage(freeMessage);
      setFreeMessage("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Conversation History */}
      <div className="flex-1 overflow-hidden">
        <ConversationHistory messages={messages} />
      </div>

      {/* Question or Input Area */}
      <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        {currentQuestion && !disabled ? (
          <div className="p-4">
            <QuestionRenderer
              question={currentQuestion}
              onAnswer={handleAnswer}
              disabled={isSubmitting}
            />
          </div>
        ) : (
          <div className="p-4">
            <AnswerInput
              value={freeMessage}
              onChange={setFreeMessage}
              onSubmit={handleSendMessage}
              disabled={disabled || isSubmitting}
              placeholder={
                currentQuestion
                  ? "Please answer the question above"
                  : "Type a message to continue planning..."
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
