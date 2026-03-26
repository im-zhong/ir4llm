/**
 * Halt node component for execution graphs.
 * Represents the end point or halting condition of execution.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

export default function HaltNode({ data, selected }: NodeProps) {
  return (
    <div
      className={cn(
        "px-4 py-2 rounded-full border-2 min-w-[80px] text-center transition-all",
        "bg-gradient-to-br from-red-400 to-red-600 border-red-600 text-white",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-red-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-red-600 !border-white"
      />

      <div className="flex items-center gap-2">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18 8L12 14L6 8" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
        </svg>
        <span className="font-semibold text-sm">Halt</span>
      </div>
    </div>
  );
}
