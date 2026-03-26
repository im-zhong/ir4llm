/**
 * PlanModeToolbar - Actions: Execute, Reset, Back buttons.
 */

import React from "react";

interface PlanModeToolbarProps {
  phase: "planning" | "executing" | "completed";
  isExecuting: boolean;
  canExecute: boolean;
  onExecute: () => void;
  onReset: () => void;
  onBack: () => void;
}

export default function PlanModeToolbar({
  phase,
  isExecuting,
  canExecute,
  onExecute,
  onReset,
  onBack,
}: PlanModeToolbarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Phase:{" "}
          <span className={`font-semibold ${
            phase === "planning"
              ? "text-blue-600"
              : phase === "executing"
              ? "text-orange-600"
              : "text-green-600"
          }`}>
            {phase.charAt(0).toUpperCase() + phase.slice(1)}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {phase === "executing" && (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Back to Planning
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
        >
          Reset
        </button>

        {phase === "planning" && (
          <button
            type="button"
            onClick={onExecute}
            disabled={!canExecute || isExecuting}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {isExecuting && (
              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            Execute Plan
          </button>
        )}

        {phase === "executing" && (
          <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
            <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span className="font-medium">Executing...</span>
          </div>
        )}

        {phase === "completed" && (
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <span className="font-medium">Completed</span>
          </div>
        )}
      </div>
    </div>
  );
}
