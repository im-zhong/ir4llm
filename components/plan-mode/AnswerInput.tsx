/**
 * AnswerInput - Input field for user answers with validation.
 */

import React from "react";

interface AnswerInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
}

export default function AnswerInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  placeholder = "Type your answer...",
  maxLength = 500,
}: AnswerInputProps) {
  const canSubmit = value.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (canSubmit) {
      onSubmit();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <textarea
            value={value}
            onChange={(e) => {
              if (e.target.value.length <= maxLength) {
                onChange(e.target.value);
              }
            }}
            disabled={disabled}
            placeholder={placeholder}
            className="w-full p-3 pr-16 border-2 border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none resize-y min-h-[60px]"
            rows={2}
          />
          {maxLength && (
            <div className="absolute bottom-2 right-2 text-xs text-gray-500 dark:text-gray-400">
              {value.length}/{maxLength}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={!canSubmit || disabled}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors h-auto self-end"
        >
          Send
        </button>
      </div>
    </form>
  );
}
