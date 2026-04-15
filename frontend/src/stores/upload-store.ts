import { create } from "zustand";
import { api } from "../lib/api";
import type { UploadItem } from "../types";

interface UploadState {
  queue: UploadItem[];
  processing: boolean;
  addFiles: (files: File[]) => void;
  processQueue: () => Promise<void>;
  removeItem: (id: string) => void;
  clearCompleted: () => void;
}

export const useUploadStore = create<UploadState>((set, get) => ({
  queue: [],
  processing: false,

  addFiles: (files: File[]) => {
    const items: UploadItem[] = files.map((file) => ({
      id: `${Date.now()}-${file.name}`,
      file,
      status: "pending" as const,
      progress: 0,
    }));
    set((state) => ({ queue: [...state.queue, ...items] }));
  },

  processQueue: async () => {
    if (get().processing) return;
    set({ processing: true });

    const queue = get().queue;
    for (const item of queue) {
      if (item.status !== "pending") continue;

      // Mark as uploading
      set((state) => ({
        queue: state.queue.map((q) =>
          q.id === item.id ? { ...q, status: "uploading" as const, progress: 50 } : q,
        ),
      }));

      try {
        const result = await api.ingestFile(item.file);
        set((state) => ({
          queue: state.queue.map((q) =>
            q.id === item.id
              ? { ...q, status: "done" as const, progress: 100, result }
              : q,
          ),
        }));
      } catch (err) {
        set((state) => ({
          queue: state.queue.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: "error" as const,
                  progress: 0,
                  error: err instanceof Error ? err.message : "Upload failed",
                }
              : q,
          ),
        }));
      }
    }

    set({ processing: false });
  },

  removeItem: (id: string) => {
    set((state) => ({ queue: state.queue.filter((q) => q.id !== id) }));
  },

  clearCompleted: () => {
    set((state) => ({
      queue: state.queue.filter((q) => q.status !== "done"),
    }));
  },
}));
