/**
 * QuestionRenderer - Displays different question types with appropriate UI.
 */

import React from "react";
import type { Question } from "@/lib/models";

interface QuestionRendererProps {
  question: Question;
  onAnswer: (answer: string | string[] | boolean) => void;
  disabled?: boolean;
}

export default function QuestionRenderer({ question, onAnswer, disabled = false }: QuestionRendererProps) {
  const [selectedAnswer, setSelectedAnswer] = React.useState<string | string[] | boolean | null>(null);
  const [textAnswer, setTextAnswer] = React.useState("");

  const handleSubmit = () => {
    if (selectedAnswer !== null && (question.type === "boolean" || textAnswer || Array.isArray(selectedAnswer) && selectedAnswer.length > 0)) {
      if (question.type === "text") {
        onAnswer(textAnswer);
      } else if (question.type === "boolean") {
        onAnswer(selectedAnswer as boolean);
      } else if (question.type === "multiple-choice") {
        onAnswer(selectedAnswer as string[]);
      } else {
        onAnswer(selectedAnswer as string);
      }
    }
  };

  const canSubmit = React.useMemo(() => {
    if (disabled) return false;
    if (question.type === "boolean") return selectedAnswer !== null;
    if (question.type === "text") return textAnswer.trim().length > 0;
    if (question.type === "single-choice") return selectedAnswer !== null;
    if (question.type === "multiple-choice") return Array.isArray(selectedAnswer) && selectedAnswer.length > 0;
    return false;
  }, [disabled, question.type, selectedAnswer, textAnswer]);

  return (
    <div className="space-y-4">
      {question.context && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <p className="text-sm text-blue-700 dark:text-blue-300">{question.context}</p>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          {question.question}
          {question.required && <span className="text-red-500 ml-1">*</span>}
        </h3>

        {question.type === "single-choice" && (
          <div className="space-y-2">
            {question.options?.map((option, index) => (
              <label
                key={index}
                className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                  selectedAnswer === option
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <input
                  type="radio"
                  name="question"
                  value={option}
                  checked={selectedAnswer === option}
                  onChange={(e) => setSelectedAnswer(e.target.value)}
                  disabled={disabled}
                  className="mr-3 h-4 w-4 text-blue-600"
                />
                <span className="text-gray-900 dark:text-gray-100">{option}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === "multiple-choice" && (
          <div className="space-y-2">
            {question.options?.map((option, index) => (
              <label
                key={index}
                className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                  Array.isArray(selectedAnswer) && selectedAnswer.includes(option)
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <input
                  type="checkbox"
                  value={option}
                  checked={Array.isArray(selectedAnswer) && selectedAnswer.includes(option)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSelectedAnswer((prev) => {
                      const current = Array.isArray(prev) ? prev : [];
                      if (checked) {
                        return [...current, option];
                      } else {
                        return current.filter((a) => a !== option);
                      }
                    });
                  }}
                  disabled={disabled}
                  className="mr-3 h-4 w-4 text-blue-600 rounded"
                />
                <span className="text-gray-900 dark:text-gray-100">{option}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === "boolean" && (
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setSelectedAnswer(true)}
              disabled={disabled}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
                selectedAnswer === true
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setSelectedAnswer(false)}
              disabled={disabled}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
                selectedAnswer === false
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              No
            </button>
          </div>
        )}

        {question.type === "text" && (
          <textarea
            value={textAnswer}
            onChange={(e) => setTextAnswer(e.target.value)}
            disabled={disabled}
            placeholder="Type your answer here..."
            className="w-full p-3 border-2 border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none resize-y min-h-[100px]"
            rows={4}
          />
        )}

        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Submit Answer
          </button>
        </div>
      </div>
    </div>
  );
}
