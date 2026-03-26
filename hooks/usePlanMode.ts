/**
 * Hook for managing plan mode state and actions.
 */

import { useState, useCallback, useEffect, useRef } from "react";
import type { PlanningSession, Question, Answer, GraphStructure } from "@/lib/models";
import { useConversation } from "./useConversation";
import { useGraphSync } from "./useGraphSync";

interface UsePlanModeReturn {
  // State
  sessionId: string | null;
  phase: "planning" | "executing" | "completed";
  currentQuestion: Question | null;
  conversation: ReturnType<typeof useConversation>;
  graph: ReturnType<typeof useGraphSync>;
  isExecuting: boolean;

  // Actions
  createSession: (userGoal: string, taskId: string) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  sendAnswer: (questionId: string, answer: string | string[] | boolean) => Promise<void>;
  sendMessage: (message: string) => Promise<void>;
  executePlan: () => Promise<void>;
  resetPlan: () => void;
  backToPlanning: () => void;
}

export function usePlanMode(): UsePlanModeReturn {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [userGoal, setUserGoal] = useState<string>("");
  const [phase, setPhase] = useState<"planning" | "executing" | "completed">("planning");
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const conversation = useConversation();
  const graph = useGraphSync();

  const abortController = useRef<AbortController | null>(null);

  /**
   * Create a new planning session.
   */
  const createSession = useCallback(async (userGoalInput: string, newTaskId: string) => {
    try {
      const response = await fetch("/api/planning-sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_goal: userGoalInput,
          task_id: newTaskId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create planning session");
      }

      const data = await response.json();
      setSessionId(data.session_id);
      setTaskId(newTaskId);
      setUserGoal(userGoalInput);
      setPhase(data.phase);

      // Clear previous state
      conversation.clearMessages();
      graph.resetGraph();
      setCurrentQuestion(null);

      // Generate first question
      await generateFirstQuestion(data.session_id, userGoalInput);
    } catch (error) {
      console.error("Error creating session:", error);
      throw error;
    }
  }, [conversation, graph]);

  /**
   * Load an existing planning session.
   */
  const loadSession = useCallback(async (sessionIdToLoad: string) => {
    try {
      const response = await fetch(`/api/planning-sessions/${sessionIdToLoad}`);

      if (!response.ok) {
        throw new Error("Failed to load planning session");
      }

      const data = await response.json();
      setSessionId(data.session_id);
      setTaskId(data.task_id);
      setUserGoal(data.user_goal);
      setPhase(data.phase);

      // Load conversation history
      conversation.clearMessages();
      data.conversation_history.forEach((msg: any) => {
        conversation.addMessage(msg);
      });

      // Load graph
      graph.setGraph(data.graph_snapshot);

      // Set current question if there's one
      const lastMessage = data.conversation_history[data.conversation_history.length - 1];
      if (lastMessage?.role === "assistant" && lastMessage?.question) {
        setCurrentQuestion(lastMessage.question);
      } else {
        setCurrentQuestion(null);
      }
    } catch (error) {
      console.error("Error loading session:", error);
      throw error;
    }
  }, [conversation, graph]);

  /**
   * Generate the first question for a new session.
   */
  const generateFirstQuestion = async (sid: string, goal: string) => {
    try {
      const response = await fetch(`/api/planning-sessions/${sid}/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to generate question");
      }

      const data = await response.json();
      setCurrentQuestion(data.question);

      // Add assistant message with question
      conversation.addMessage({
        role: "assistant",
        content: data.question.question,
        timestamp: new Date().toISOString(),
        question: data.question,
      });
    } catch (error) {
      console.error("Error generating question:", error);
    }
  };

  /**
   * Send an answer to the current question.
   */
  const sendAnswer = useCallback(async (questionId: string, answer: string | string[] | boolean) => {
    if (!sessionId) return;

    try {
      const response = await fetch(`/api/planning-sessions/${sessionId}/answer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question_id: questionId,
          answer,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process answer");
      }

      const data = await response.json();

      // Update graph
      graph.setGraph(data.graph_snapshot);

      // Add messages to conversation
      const lastMessage = conversation.messages[conversation.messages.length - 1];
      if (lastMessage?.question?.id === questionId) {
        // Add user answer
        const answerContent = Array.isArray(answer) ? answer.join(", ") : String(answer);
        conversation.addMessage({
          role: "user",
          content: answerContent,
          timestamp: new Date().toISOString(),
          answer: {
            question_id: questionId,
            answer,
            timestamp: new Date().toISOString(),
          },
        });
      }

      // Add assistant response
      conversation.addMessage({
        role: "assistant",
        content: data.message,
        timestamp: new Date().toISOString(),
        graph_update: {
          type: "nodes_modified",
          affected_ids: Object.keys(data.graph_snapshot.nodes),
          description: data.message,
        },
      });

      // Generate next question if not complete
      if (!data.is_complete) {
        await generateNextQuestion(sessionId);
      } else {
        setCurrentQuestion(null);
      }
    } catch (error) {
      console.error("Error sending answer:", error);
      throw error;
    }
  }, [sessionId, conversation, graph]);

  /**
   * Generate the next question.
   */
  const generateNextQuestion = async (sid: string) => {
    try {
      const response = await fetch(`/api/planning-sessions/${sid}/question`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to generate question");
      }

      const data = await response.json();
      setCurrentQuestion(data.question);

      conversation.addMessage({
        role: "assistant",
        content: data.question.question,
        timestamp: new Date().toISOString(),
        question: data.question,
      });
    } catch (error) {
      console.error("Error generating next question:", error);
    }
  };

  /**
   * Send a free-form message.
   */
  const sendMessage = useCallback(async (message: string) => {
    if (!sessionId) return;

    try {
      // Add user message
      conversation.addMessage({
        role: "user",
        content: message,
        timestamp: new Date().toISOString(),
      });

      // Process as a modification request
      const response = await fetch(`/api/planning-sessions/${sessionId}/suggest`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_request: message,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process message");
      }

      const data = await response.json();

      // Update graph
      graph.setGraph(data.graph_snapshot);

      // Add assistant response
      conversation.addMessage({
        role: "assistant",
        content: data.message,
        timestamp: new Date().toISOString(),
        graph_update: {
          type: "nodes_modified",
          affected_ids: Object.keys(data.graph_snapshot.nodes),
          description: data.message,
        },
      });

      // Generate next question if needed
      if (!data.is_complete && !currentQuestion) {
        await generateNextQuestion(sessionId);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      throw error;
    }
  }, [sessionId, conversation, graph, currentQuestion]);

  /**
   * Execute the planned graph.
   */
  const executePlan = useCallback(async () => {
    if (!sessionId) return;

    setIsExecuting(true);

    try {
      const response = await fetch(`/api/planning-sessions/${sessionId}/execute`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to execute plan");
      }

      const data = await response.json();
      setPhase(data.phase);

      // Set up SSE for real-time updates
      abortController.current = new AbortController();

      const eventSource = new EventSource(
        `/api/planning-sessions/${sessionId}/stream`
      );

      eventSource.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);

        switch (data.type) {
          case "session_update":
            setPhase(data.phase);
            break;
          case "completed":
            setPhase("completed");
            setIsExecuting(false);
            eventSource.close();
            break;
        }
      });

      eventSource.onerror = () => {
        eventSource.close();
        setIsExecuting(false);
      };
    } catch (error) {
      console.error("Error executing plan:", error);
      setIsExecuting(false);
      throw error;
    }
  }, [sessionId]);

  /**
   * Reset the plan.
   */
  const resetPlan = useCallback(() => {
    setSessionId(null);
    setTaskId(null);
    setUserGoal("");
    setPhase("planning");
    setCurrentQuestion(null);
    setIsExecuting(false);
    conversation.clearMessages();
    graph.resetGraph();
    abortController.current?.abort();
  }, [conversation, graph]);

  /**
   * Go back to planning phase from execution.
   */
  const backToPlanning = useCallback(() => {
    if (!sessionId) return;

    abortController.current?.abort();
    setIsExecuting(false);
    setPhase("planning");
  }, [sessionId]);

  return {
    sessionId,
    phase,
    currentQuestion,
    conversation,
    graph,
    isExecuting,
    createSession,
    loadSession,
    sendAnswer,
    sendMessage,
    executePlan,
    resetPlan,
    backToPlanning,
  };
}
