import { create } from "zustand";
import type { AppView } from "../types";

interface AppState {
  currentView: AppView;
  theme: "light" | "dark" | "system";
  rightPanelOpen: boolean;
  rightPanelSlug: string | null;
  setView: (view: AppView) => void;
  toggleTheme: () => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
  openRightPanel: (slug: string) => void;
  closeRightPanel: () => void;
}

function applyTheme(theme: "light" | "dark" | "system") {
  const root = document.documentElement;
  if (theme === "system") {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", prefersDark);
  } else {
    root.classList.toggle("dark", theme === "dark");
  }
}

function getInitialTheme(): "light" | "dark" | "system" {
  const stored = localStorage.getItem("llm-wiki-theme");
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
}

const initialTheme = getInitialTheme();
applyTheme(initialTheme);

export const useAppStore = create<AppState>((set, get) => ({
  currentView: "wiki",
  theme: initialTheme,
  rightPanelOpen: false,
  rightPanelSlug: null,

  setView: (view) => set({ currentView: view }),

  toggleTheme: () => {
    const current = get().theme;
    const next = current === "light" ? "dark" : current === "dark" ? "system" : "light";
    localStorage.setItem("llm-wiki-theme", next);
    applyTheme(next);
    set({ theme: next });
  },

  setTheme: (theme) => {
    localStorage.setItem("llm-wiki-theme", theme);
    applyTheme(theme);
    set({ theme });
  },

  openRightPanel: (slug) => set({ rightPanelOpen: true, rightPanelSlug: slug }),
  closeRightPanel: () => set({ rightPanelOpen: false, rightPanelSlug: null }),
}));
