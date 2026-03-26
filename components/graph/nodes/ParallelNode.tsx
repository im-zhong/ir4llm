/**
 * Parallel node component for execution graphs.
 * Represents parallel execution of multiple branches.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

const mergeStrategyLabels: Record<string, string> = {
  all: 'All',
  any: 'Any',
  first: 'First',
};

export default function ParallelNode({ data, selected }: NodeProps) {
  const { merge_strategy: mergeStrategy = 'all' } = data;

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg border-2 min-w-[160px] max-w-[220px] transition-all",
        "border-cyan-500 bg-gradient-to-br from-cyan-50 to-blue-50",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-cyan-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-cyan-500 !border-white"
      />

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-cyan-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <span className="font-bold text-sm">Parallel</span>
        </div>

        <div className="text-xs text-gray-700 bg-white/50 px-2 py-1 rounded">
          Merge: {mergeStrategyLabels[mergeStrategy] || mergeStrategy}
        </div>

        <div className="grid grid-cols-3 gap-1 mt-1 w-full">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-1 bg-cyan-400 rounded-full"
            />
          ))}
        </div>

        <div className="text-xs text-gray-500 mt-1">
          Execute branches concurrently
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-cyan-500 !border-white"
      />
    </div>
  );
}
