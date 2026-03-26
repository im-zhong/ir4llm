/**
 * Hook for managing conversation history.
 */

import { useState, useCallback } from "react";
import type { ConversationMessage } from "@/lib/models";

interface UseConversationReturn {
  messages: ConversationMessage[];
  addMessage: (message: ConversationMessage) => void;
  updateMessage: (index: number, message: ConversationMessage) => void;
  clearMessages: () => void;
  messageCount: number;
}

export function useConversation(initialMessages: ConversationMessage[] = []): UseConversationReturn {
  const [messages, setMessages] = useState<ConversationMessage[]>(initialMessages);

  const addMessage = useCallback((message: ConversationMessage) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const updateMessage = useCallback((index: number, message: ConversationMessage) => {
    setMessages((prev) => {
      const newMessages = [...prev];
      if (index >= 0 && index < newMessages.length) {
        newMessages[index] = message;
      }
      return newMessages;
    });
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    addMessage,
    updateMessage,
    clearMessages,
    messageCount: messages.length,
  };
}
