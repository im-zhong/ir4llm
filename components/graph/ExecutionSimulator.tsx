/**
 * Execution simulator component for graph visualization.
 * Simulates execution through the graph with step-by-step controls.
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { GraphStructure, GraphNode, GraphEdge, GraphEvent } from '@/lib/models/graph';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ExecutionSimulatorProps {
  graphData: GraphStructure;
  isRunning: boolean;
  onStart: () => void;
  onStop: () => void;
  onStep: () => void;
  onReset: () => void;
  currentNodeId: string | null;
  executedPath: string[];
  events: GraphEvent[];
}

export default function ExecutionSimulator({
  graphData,
  isRunning,
  onStart,
  onStop,
  onStep,
  onReset,
  currentNodeId,
  executedPath,
  events,
}: ExecutionSimulatorProps) {
  const [autoPlay, setAutoPlay] = useState(false);
  const [speed, setSpeed] = useState(1000);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (autoPlay && isRunning) {
      interval = setInterval(() => {
        onStep();
      }, speed);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoPlay, isRunning, speed, onStep]);

  const toggleAutoPlay = useCallback(() => {
    if (!autoPlay) {
      onStart();
    } else {
      onStop();
    }
    setAutoPlay(!autoPlay);
  }, [autoPlay, onStart, onStop]);

  const currentNode = currentNodeId ? graphData.nodes[currentNodeId] : null;

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Execution Simulator</CardTitle>
          <Button onClick={onReset} variant="outline" size="sm">
            Reset
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Current Node Info */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase">
            Current Node
          </label>
          {currentNode ? (
            <div className="mt-1 p-2 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-blue-900">{currentNode.type}</span>
                <span className="text-xs text-gray-600">({currentNodeId})</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 mt-1">
              {isRunning ? 'No node active' : 'Not running'}
            </p>
          )}
        </div>

        {/* Execution Stats */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase">
            Execution Progress
          </label>
          <div className="mt-1 text-sm text-gray-700">
            Nodes executed: {executedPath.length} / {Object.keys(graphData.nodes).length}
          </div>
          <div className="mt-1 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
              style={{
                width: `${(executedPath.length / Object.keys(graphData.nodes).length) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-2">
          <div className="flex gap-2">
            {!autoPlay ? (
              <Button
                onClick={toggleAutoPlay}
                size="sm"
                className="flex-1"
                variant={isRunning ? 'destructive' : 'default'}
              >
                {isRunning ? 'Pause' : 'Play'}
              </Button>
            ) : (
              <Button
                onClick={toggleAutoPlay}
                size="sm"
                className="flex-1"
                variant="destructive"
              >
                Stop
              </Button>
            )}
            <Button
              onClick={onStep}
              size="sm"
              variant="outline"
              className="flex-1"
              disabled={!isRunning || autoPlay}
            >
              Step
            </Button>
          </div>

          {/* Speed Control */}
          {autoPlay && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">
                Speed: {speed}ms
              </label>
              <input
                type="range"
                min={200}
                max={2000}
                step={100}
                value={speed}
                onChange={(e) => setSpeed(parseInt(e.target.value))}
                className="w-full"
              />
            </div>
          )}
        </div>

        {/* Execution Log */}
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase">
            Execution Log
          </label>
          <div className="mt-1 h-40 overflow-y-auto bg-gray-50 rounded-md p-2 text-xs font-mono space-y-1">
            {events.length === 0 ? (
              <p className="text-gray-500">No events yet. Start execution to see log.</p>
            ) : (
              events.map((event, index) => (
                <div key={index} className="border-b border-gray-200 pb-1 last:border-0">
                  <span className="text-gray-500">
                    [{new Date(event.timestamp).toLocaleTimeString()}]
                  </span>{' '}
                  <span className="font-semibold">{event.event_type}</span>{' '}
                  <span className="text-blue-600">{event.node_id}</span>
                  {event.data && (
                    <span className="text-gray-600 ml-1">
                      {JSON.stringify(event.data)}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Executed Path */}
        {executedPath.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase">
              Execution Path
            </label>
            <div className="mt-1 flex flex-wrap gap-1">
              {executedPath.map((nodeId, index) => (
                <span
                  key={nodeId}
                  className={`px-2 py-0.5 rounded text-xs ${
                    nodeId === currentNodeId
                      ? 'bg-blue-500 text-white'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {index + 1}. {nodeId}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
