import { create } from "zustand";
import { api } from "../lib/api";
import { readSSE } from "../lib/stream";
import type { ChatMessage } from "../types";

interface ChatState {
  messages: ChatMessage[];
  streaming: boolean;
  sendQuery: (question: string) => Promise<void>;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  streaming: false,

  sendQuery: async (question: string) => {
    if (get().streaming) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: new Date().toISOString(),
    };

    const assistantMsg: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      sources: [],
      timestamp: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMsg, assistantMsg],
      streaming: true,
    }));

    try {
      const response = await api.query(question);

      await readSSE(response, {
        onSources: (sources) => {
          set((state) => {
            const msgs = [...state.messages];
            const last = msgs[msgs.length - 1];
            if (last.role === "assistant") {
              msgs[msgs.length - 1] = { ...last, sources };
            }
            return { messages: msgs };
          });
        },
        onToken: (token) => {
          set((state) => {
            const msgs = [...state.messages];
            const last = msgs[msgs.length - 1];
            if (last.role === "assistant") {
              msgs[msgs.length - 1] = {
                ...last,
                content: last.content + token,
              };
            }
            return { messages: msgs };
          });
        },
        onDone: () => {
          set({ streaming: false });
        },
        onError: (error) => {
          set((state) => {
            const msgs = [...state.messages];
            const last = msgs[msgs.length - 1];
            if (last.role === "assistant") {
              msgs[msgs.length - 1] = {
                ...last,
                content: last.content || `Error: ${error}`,
              };
            }
            return { messages: msgs, streaming: false };
          });
        },
      });
    } catch (err) {
      set((state) => {
        const msgs = [...state.messages];
        const last = msgs[msgs.length - 1];
        if (last.role === "assistant") {
          msgs[msgs.length - 1] = {
            ...last,
            content: `Error: ${err instanceof Error ? err.message : "Query failed"}`,
          };
        }
        return { messages: msgs, streaming: false };
      });
    }
  },

  clearMessages: () => set({ messages: [] }),
}));
