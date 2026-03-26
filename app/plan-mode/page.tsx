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
import { AppSidebar } from '@/components/app-sidebar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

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
      <AppSidebar>
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-2xl mx-auto">
              <Card className="shadow-lg">
                <CardContent className="p-8">
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Enter your goal below to get started.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label htmlFor="goal" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        What would you like to accomplish?
                      </label>
                      <Textarea
                        id="goal"
                        value={userGoal}
                        onChange={(e) => setUserGoal(e.target.value)}
                        placeholder="e.g., Search for recent AI papers and summarize the key findings..."
                        rows={5}
                        className="min-h-[120px]"
                      />
                    </div>

                    <Button
                      onClick={handleStartPlanning}
                      disabled={!userGoal.trim()}
                      className="text-lg w-full"
                    >
                      Start Planning
                    </Button>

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
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </AppSidebar>
    );
  }

  return (
    <AppSidebar>
      <div className="bg-gray-50 dark:bg-gray-900 h-screen flex flex-col">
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
    </AppSidebar>
  );
}
