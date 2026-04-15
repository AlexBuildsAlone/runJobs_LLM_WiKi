import { create } from "zustand";
import { api } from "../lib/api";
import type { WikiPage, WikiTreeNode, SearchResult } from "../types";

interface WikiState {
  tree: WikiTreeNode[];
  currentPage: WikiPage | null;
  searchResults: SearchResult[];
  loading: boolean;
  error: string | null;
  fetchTree: () => Promise<void>;
  fetchPage: (slug: string) => Promise<void>;
  searchPages: (query: string) => Promise<void>;
  clearSearch: () => void;
}

export const useWikiStore = create<WikiState>((set) => ({
  tree: [],
  currentPage: null,
  searchResults: [],
  loading: false,
  error: null,

  fetchTree: async () => {
    set({ loading: true, error: null });
    try {
      const tree = await api.getWikiTree();
      set({ tree, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to fetch tree",
        loading: false,
      });
    }
  },

  fetchPage: async (slug: string) => {
    set({ loading: true, error: null });
    try {
      const page = await api.getWikiPage(slug);
      set({ currentPage: page, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to fetch page",
        loading: false,
      });
    }
  },

  searchPages: async (query: string) => {
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }
    set({ loading: true, error: null });
    try {
      const results = await api.searchWiki(query);
      set({ searchResults: results, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Search failed",
        loading: false,
      });
    }
  },

  clearSearch: () => set({ searchResults: [] }),
}));
