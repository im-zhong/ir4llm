/**
 * Operation node component for execution graphs.
 * Represents operations: SEARCH, READ, VERIFY, SUMMARIZE, OUTPUT, CHAT, TOOL, CALL.
 */

import React from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { cn } from '@/lib/utils';

type NodeStatus = 'pending' | 'running' | 'success' | 'failed';

const operationIcons: Record<string, string> = {
  SEARCH: '🔍',
  READ: '📖',
  VERIFY: '✅',
  SUMMARIZE: '📝',
  OUTPUT: '📤',
  CHAT: '💬',
  TOOL: '🔧',
  CALL: '📞',
};

const statusColors: Record<NodeStatus, string> = {
  pending: 'border-gray-300 bg-white',
  running: 'border-blue-500 bg-blue-50 animate-pulse',
  success: 'border-green-500 bg-green-50',
  failed: 'border-red-500 bg-red-50',
};

const statusBadges: Record<NodeStatus, { text: string; variant: any }> = {
  pending: { text: 'Pending', variant: 'default' },
  running: { text: 'Running', variant: 'warning' },
  success: { text: 'Success', variant: 'success' },
  failed: { text: 'Failed', variant: 'error' },
};

function abbreviateArgs(args?: Record<string, any>): string {
  if (!args) return '';
  const keys = Object.keys(args);
  if (keys.length === 0) return '';
  return keys.slice(0, 2).map(key => `${key}=${args[key]}`).join(', ') + (keys.length > 2 ? '...' : '');
}

export default function OperationNode({ data, selected }: NodeProps) {
  const { type, args } = data;
  const status: NodeStatus = (data.status as NodeStatus) || 'pending';
  const icon = operationIcons[type] || '⚙️';
  const abbreviatedArgs = abbreviateArgs(args);

  return (
    <div
      className={cn(
        "px-4 py-3 rounded-lg border-2 min-w-[150px] max-w-[200px] transition-all",
        statusColors[status as NodeStatus],
        "shadow-md hover:shadow-lg",
        selected && "ring-2 ring-offset-2 ring-blue-500"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-gray-400 !border-white"
      />

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="font-semibold text-sm">{type}</span>
        </div>

        {abbreviatedArgs && (
          <div className="text-xs text-gray-500 truncate" title={JSON.stringify(args, null, 2)}>
            {abbreviatedArgs}
          </div>
        )}

        <div className="mt-1">
          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold bg-gray-100 text-gray-700">
            {statusBadges[status as NodeStatus].text}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-gray-400 !border-white"
      />
    </div>
  );
}
