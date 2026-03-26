/**
 * Side panel for viewing and editing graph node details.
 * Displays node information and provides editing capabilities.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { Node } from 'reactflow';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface GraphDetailsPanelProps {
  node?: Node | null;
  onClose: () => void;
  onNodeEdit?: (node: Node, newData: any) => void;
  readOnly?: boolean;
}

export default function GraphDetailsPanel({
  node,
  onClose,
  onNodeEdit,
  readOnly = false,
}: GraphDetailsPanelProps) {
  const [editing, setEditing] = useState(false);
  const [editedData, setEditedData] = useState<Record<string, any>>({});

  useEffect(() => {
    if (node) {
      setEditedData(node.data);
      setEditing(false);
    }
  }, [node]);

  if (!node) {
    return (
      <div className="w-80 h-full border-l border-gray-200 bg-gray-50 p-4 animate-slide-right">
        <p className="text-sm text-gray-500">Select a node to view details</p>
      </div>
    );
  }

  const handleSave = () => {
    if (onNodeEdit) {
      onNodeEdit(node, editedData);
    }
    setEditing(false);
  };

  const handleInputChange = (key: string, value: any) => {
    setEditedData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleArgsChange = (argsString: string) => {
    try {
      const parsedArgs = JSON.parse(argsString || '{}');
      setEditedData((prev) => ({
        ...prev,
        args: parsedArgs,
      }));
    } catch (e) {
      // Invalid JSON, don't update
    }
  };

  return (
    <div className="w-80 h-full border-l border-gray-200 bg-white shadow-lg flex flex-col animate-slide-right">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="font-semibold text-gray-900">Node Details</h3>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{node.data.type}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Node ID
              </label>
              <p className="text-sm font-mono text-gray-900 mt-1">{node.id}</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Status
              </label>
              <div className="mt-1">
                <Badge
                  variant={
                    node.data.status === 'success'
                      ? 'success'
                      : node.data.status === 'failed'
                        ? 'error'
                        : node.data.status === 'running'
                          ? 'warning'
                          : 'default'
                  }
                >
                  {node.data.status || 'pending'}
                </Badge>
              </div>
            </div>

            {editing && !readOnly ? (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 uppercase">
                  Arguments (JSON)
                </label>
                <textarea
                  className="w-full h-32 px-3 py-2 text-sm font-mono border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={JSON.stringify(editedData.args || {}, null, 2)}
                  onChange={(e) => handleArgsChange(e.target.value)}
                />
              </div>
            ) : (
              node.data.args && Object.keys(node.data.args).length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase">
                    Arguments
                  </label>
                  <pre className="text-xs font-mono bg-gray-50 p-2 rounded mt-1 overflow-x-auto">
                    {JSON.stringify(node.data.args, null, 2)}
                  </pre>
                </div>
              )
            )}

            {/* Branch-specific fields */}
            {node.data.type === 'BRANCH' && (
              <>
                {editing && !readOnly ? (
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      Condition
                    </label>
                    <Input
                      className="mt-1"
                      value={editedData.condition || ''}
                      onChange={(e) => handleInputChange('condition', e.target.value)}
                    />
                  </div>
                ) : (
                  node.data.condition && (
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">
                        Condition
                      </label>
                      <p className="text-sm font-mono text-gray-900 mt-1">
                        {node.data.condition}
                      </p>
                    </div>
                  )
                )}
              </>
            )}

            {/* Loop-specific fields */}
            {node.data.type === 'LOOP_START' && (
              <>
                {editing && !readOnly ? (
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">
                        Condition Expression
                      </label>
                      <Input
                        className="mt-1"
                        value={editedData.condition_expression || ''}
                        onChange={(e) =>
                          handleInputChange('condition_expression', e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">
                        Max Iterations
                      </label>
                      <Input
                        type="number"
                        className="mt-1"
                        value={editedData.max_iterations || ''}
                        onChange={(e) =>
                          handleInputChange('max_iterations', parseInt(e.target.value) || undefined)
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {node.data.condition_expression && (
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase">
                          Condition
                        </label>
                        <p className="text-sm font-mono text-gray-900 mt-1">
                          {node.data.condition_expression}
                        </p>
                      </div>
                    )}
                    {node.data.max_iterations !== undefined && (
                      <div>
                        <label className="text-xs font-semibold text-gray-500 uppercase">
                          Max Iterations
                        </label>
                        <p className="text-sm text-gray-900 mt-1">
                          {node.data.max_iterations}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* Parallel-specific fields */}
            {node.data.type === 'PARALLEL' && (
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase">
                  Merge Strategy
                </label>
                <Badge variant="default" className="mt-1">
                  {node.data.merge_strategy || 'all'}
                </Badge>
              </div>
            )}

            {/* Switch-specific fields */}
            {node.data.type === 'SWITCH' && (
              <>
                {editing && !readOnly ? (
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      Switch Variable
                    </label>
                    <Input
                      className="mt-1"
                      value={editedData.switch_variable || ''}
                      onChange={(e) => handleInputChange('switch_variable', e.target.value)}
                    />
                  </div>
                ) : (
                  node.data.switch_variable && (
                    <div>
                      <label className="text-xs font-semibold text-gray-500 uppercase">
                        Switch Variable
                      </label>
                      <p className="text-sm font-mono text-gray-900 mt-1">
                        {node.data.switch_variable}
                      </p>
                    </div>
                  )
                )}
                {node.data.switch_cases && Object.keys(node.data.switch_cases).length > 0 && (
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase">
                      Cases
                    </label>
                    <div className="mt-1 space-y-1">
                      {Object.entries(node.data.switch_cases).map(([key, value]) => (
                        <div
                          key={key}
                          className="text-xs font-mono bg-gray-50 px-2 py-1 rounded"
                        >
                          <span className="text-blue-600">{key}</span> →{' '}
                          <span className="text-gray-600">{value as string}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Position info */}
        <Card>
          <CardContent className="pt-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">
                Position
              </label>
              <p className="text-sm font-mono text-gray-900 mt-1">
                X: {node.position.x.toFixed(0)}, Y: {node.position.y.toFixed(0)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {!readOnly && (
        <div className="p-4 border-t border-gray-200 space-y-2">
          {editing ? (
            <>
              <Button onClick={handleSave} className="w-full" size="sm">
                Save Changes
              </Button>
              <Button
                onClick={() => setEditing(false)}
                variant="outline"
                className="w-full"
                size="sm"
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button onClick={() => setEditing(true)} className="w-full" size="sm">
              Edit Node
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
