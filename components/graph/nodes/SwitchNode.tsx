/**
 * Switch node component for execution graphs.
 * Represents switch-case conditional branching.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

export default function SwitchNode({ data, selected }: NodeProps) {
  const { switch_variable: variable, switch_cases: cases = {} } = data;
  const caseKeys = Object.keys(cases);

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg border-2 min-w-[160px] max-w-[240px] transition-all",
        "border-indigo-500 bg-gradient-to-br from-indigo-50 to-violet-50",
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-indigo-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-indigo-500 !border-white"
      />

      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-indigo-700">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
          <span className="font-bold text-sm">Switch</span>
        </div>

        {variable && (
          <div className="text-xs text-gray-700 font-mono bg-white/50 px-2 py-1 rounded">
            {variable}
          </div>
        )}

        <div className="w-full">
          <div className="text-xs text-gray-600 mb-1">Cases:</div>
          <div className="space-y-0.5">
            {caseKeys.slice(0, 4).map((caseKey, index) => (
              <div
                key={caseKey}
                className="text-xs bg-white/60 px-2 py-0.5 rounded text-gray-700 truncate"
              >
                {caseKey}
              </div>
            ))}
            {caseKeys.length > 4 && (
              <div className="text-xs text-gray-500 italic">
                +{caseKeys.length - 4} more...
              </div>
            )}
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-indigo-500 !border-white"
      />
    </div>
  );
}
