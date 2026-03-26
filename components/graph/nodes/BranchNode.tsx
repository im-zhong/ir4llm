/**
 * Branch node component for execution graphs.
 * Represents conditional branching with true/false paths.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

export default function BranchNode({ data, selected }: NodeProps) {
  const { condition } = data;

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg border-2 min-w-[160px] max-w-[220px] transition-all",
        "border-amber-500 bg-gradient-to-br from-amber-50 to-orange-50",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-amber-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-amber-500 !border-white !top-[-6px]"
      />

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-amber-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="font-bold text-sm">Branch</span>
        </div>

        {condition && (
          <div className="text-xs text-gray-700 font-mono bg-white/50 px-2 py-1 rounded">
            {condition}
          </div>
        )}

        <div className="flex justify-between w-full gap-2 mt-1">
          <div className="flex-1 text-center text-xs font-semibold text-green-600 bg-green-100 rounded py-1">
            True ✓
          </div>
          <div className="flex-1 text-center text-xs font-semibold text-red-600 bg-red-100 rounded py-1">
            False ✗
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        id="true"
        className="!w-2.5 !h-2.5 !bg-green-500 !border-white !left-[25%] translate-x-[-50%]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="false"
        className="!w-2.5 !h-2.5 !bg-red-500 !border-white !left-[75%] translate-x-[-50%]"
      />
    </div>
  );
}
