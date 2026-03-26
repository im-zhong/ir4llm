/**
 * Plan Mode Page - Split-screen layout with chat panel (left) and graph panel (right).
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { randomUUID } from 'crypto';
import { usePlanMode } from '@/hooks/usePlanMode';
import GraphVisualization, { type GraphVisualizationRef } from '@/components/graph/GraphVisualization';
import PlanModeChatInterface from '@/components/plan-mode/PlanModeChatInterface';
import PlanModeToolbar from '@/components/plan-mode/PlanModeToolbar';
import GraphStatusIndicator from '@/components/plan-mode/GraphStatusIndicator';

export default function PlanModePage() {
  const planMode = usePlanMode();
  const [userGoal, setUserGoal] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const graphRef = useRef<GraphVisualizationRef>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleStartPlanning = async () => {
    if (!userGoal.trim()) return;

    try {
      const taskId = randomUUID();
      await planMode.createSession(userGoal, taskId);
      setHasStarted(true);
    } catch (error) {
      console.error('Error starting planning:', error);
      alert('Failed to start planning. Please try again.');
    }
  };

  const handleExecute = async () => {
    try {
      await planMode.executePlan();
      if (graphRef.current) {
        setTimeout(() => graphRef.current?.fitView({ padding: 0.2, duration: 800 }), 100);
      }
    } catch (error) {
      console.error('Error executing plan:', error);
      alert('Failed to execute plan. Please try again.');
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset? This will clear all progress.')) {
      planMode.resetPlan();
      setHasStarted(false);
      setUserGoal('');
    }
  };

  const handleBack = () => {
    planMode.backToPlanning();
  };

  // Check if graph can be executed
  const canExecute = planMode.graph.graph && (
    Object.keys(planMode.graph.graph.nodes).length > 0 &&
    Object.values(planMode.graph.graph.nodes).some(n => n.type === 'START') &&
    Object.values(planMode.graph.graph.nodes).some(n => n.type === 'OUTPUT' || n.type === 'HALT')
  );

  if (!hasStarted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                Plan Mode
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Build an execution graph step-by-step through conversational guidance.
                Enter your goal below to get started.
              </p>

              <div className="space-y-4">
                <div>
                  <label htmlFor="goal" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    What would you like to accomplish?
                  </label>
                  <textarea
                    id="goal"
                    value={userGoal}
                    onChange={(e) => setUserGoal(e.target.value)}
                    placeholder="e.g., Search for recent AI papers and summarize the key findings..."
                    className="w-full p-4 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 outline-none resize-y min-h-[120px]"
                    rows={5}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleStartPlanning}
                  disabled={!userGoal.trim()}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-lg"
                >
                  Start Planning
                </button>

                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    How it works:
                  </h3>
                  <ol className="space-y-2 text-sm text-gray-600 dark:text-gray-400 list-decimal list-inside">
                    <li>Enter your goal above</li>
                    <li>Answer conversational questions to build the graph</li>
                    <li>Watch the graph update in real-time</li>
                    <li>Click "Execute Plan" when ready</li>
                    <li>Review the results</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Toolbar */}
      <PlanModeToolbar
        phase={planMode.phase}
        isExecuting={planMode.isExecuting}
        canExecute={canExecute}
        onExecute={handleExecute}
        onReset={handleReset}
        onBack={handleBack}
      />

      {/* Main Content - Split Screen */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Chat Interface */}
        <div className="w-1/2 flex flex-col border-r border-gray-200 dark:border-gray-700">
          <PlanModeChatInterface
            currentQuestion={planMode.currentQuestion}
            messages={planMode.conversation.messages}
            onAnswer={planMode.sendAnswer}
            onSendMessage={planMode.sendMessage}
            disabled={planMode.phase !== 'planning' || planMode.isExecuting}
          />
        </div>

        {/* Right Panel - Graph Visualization */}
        <div className="w-1/2 flex flex-col">
          {/* Graph Status Indicator */}
          <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <GraphStatusIndicator
              graph={planMode.graph.graph}
              variables={planMode.graph.lastSyncTime ? {} : {}}
              lastUpdated={planMode.graph.lastSyncTime}
            />
          </div>

          {/* Graph Visualization */}
          <div className="flex-1">
            <GraphVisualization
              ref={graphRef}
              graphData={planMode.graph.graph}
              readOnly={planMode.phase !== 'planning'}
              direction="TB"
              highlightedNodes={planMode.phase === 'executing' ? [] : []}
              autoUpdateLayout={true}
              animatedUpdates={true}
              highlightRecentChanges={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
