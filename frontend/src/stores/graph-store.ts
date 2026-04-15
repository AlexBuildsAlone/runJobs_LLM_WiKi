import { create } from "zustand";
import { api } from "../lib/api";
import type { GraphData } from "../types";

interface GraphState {
  graphData: GraphData | null;
  selectedNode: string | null;
  colorMode: "type" | "community";
  loading: boolean;
  error: string | null;
  fetchGraph: () => Promise<void>;
  selectNode: (nodeId: string | null) => void;
  setColorMode: (mode: "type" | "community") => void;
}

export const useGraphStore = create<GraphState>((set) => ({
  graphData: null,
  selectedNode: null,
  colorMode: "type",
  loading: false,
  error: null,

  fetchGraph: async () => {
    set({ loading: true, error: null });
    try {
      const data = await api.getGraphData();
      set({ graphData: data, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to fetch graph",
        loading: false,
      });
    }
  },

  selectNode: (nodeId) => set({ selectedNode: nodeId }),

  setColorMode: (mode) => set({ colorMode: mode }),
}));
