/**
 * Loop node component for execution graphs.
 * Represents looping constructs with condition and iteration limits.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

export default function LoopNode({ data, selected }: NodeProps) {
  const { condition_expression: condition, max_iterations } = data;

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg border-2 min-w-[180px] max-w-[240px] transition-all",
        "border-purple-500 bg-gradient-to-br from-purple-50 to-pink-50",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-purple-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-purple-500 !border-white"
      />

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-purple-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span className="font-bold text-sm">Loop</span>
        </div>

        {condition && (
          <div className="text-xs text-gray-700 font-mono bg-white/50 px-2 py-1 rounded w-full text-center">
            {condition}
          </div>
        )}

        {max_iterations !== undefined && (
          <div className="text-xs text-purple-600 bg-purple-100 px-2 py-0.5 rounded-full">
            Max: {max_iterations} iterations
          </div>
        )}

        <div className="flex gap-2 text-xs text-gray-600 mt-1">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-400"></span>
            Continue
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-gray-400"></span>
            Exit
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        id="continue"
        className="!w-2.5 !h-2.5 !bg-green-500 !border-white !left-[35%] translate-x-[-50%]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="exit"
        className="!w-2.5 !h-2.5 !bg-gray-500 !border-white !left-[65%] translate-x-[-50%]"
      />
    </div>
  );
}
