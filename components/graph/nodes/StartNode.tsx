/**
 * Start node component for execution graphs.
 * Represents the entry point of an execution graph.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

export default function StartNode({ data, selected }: NodeProps) {
  return (
    <div
      className={cn(
        "px-4 py-2 rounded-full border-2 min-w-[80px] text-center transition-all",
        "bg-gradient-to-br from-green-400 to-green-600 border-green-600 text-white",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-green-500"
      )}
    >
      <div className="flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span className="font-semibold text-sm">Start</span>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-green-600 !border-white"
      />
    </div>
  );
}
