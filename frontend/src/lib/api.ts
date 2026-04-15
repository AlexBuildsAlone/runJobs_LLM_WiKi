import type {
  WikiPage,
  WikiTreeNode,
  SearchResult,
  GraphData,
  LintReport,
  IngestResult,
  StatsData,
  LogEntry,
} from "../types";

const API_BASE = "";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "Unknown error");
    throw new ApiError(response.status, text);
  }

  return response.json();
}

async function fetchRaw(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE}${path}`, options);

  if (!response.ok) {
    const text = await response.text().catch(() => "Unknown error");
    throw new ApiError(response.status, text);
  }

  return response;
}

export const api = {
  getWikiTree(): Promise<WikiTreeNode[]> {
    return fetchApi<WikiTreeNode[]>("/api/wiki/tree");
  },

  getWikiPage(slug: string): Promise<WikiPage> {
    return fetchApi<WikiPage>(`/api/wiki/pages/${encodeURIComponent(slug)}`);
  },

  searchWiki(query: string): Promise<SearchResult[]> {
    return fetchApi<SearchResult[]>(
      `/api/wiki/search?q=${encodeURIComponent(query)}`,
    );
  },

  async ingestFile(file: File): Promise<IngestResult> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE}/api/ingest`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "Upload failed");
      throw new ApiError(response.status, text);
    }

    return response.json();
  },

  async query(question: string): Promise<Response> {
    return fetchRaw("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
  },

  fetchUrl(url: string): Promise<IngestResult> {
    return fetchApi<IngestResult>("/api/fetch", {
      method: "POST",
      body: JSON.stringify({ url }),
    });
  },

  lint(): Promise<LintReport> {
    return fetchApi<LintReport>("/api/lint", { method: "POST" });
  },

  getGraphData(): Promise<GraphData> {
    return fetchApi<GraphData>("/api/graph");
  },

  async downloadBackup(): Promise<void> {
    const response = await fetchRaw("/api/backup");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `llm-wiki-backup-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  async uploadRestore(file: File): Promise<{ success: boolean; message: string }> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE}/api/restore`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "Restore failed");
      throw new ApiError(response.status, text);
    }

    return response.json();
  },

  async exportObsidian(): Promise<void> {
    const response = await fetchRaw("/api/export/obsidian");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `llm-wiki-obsidian-${new Date().toISOString().slice(0, 10)}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  getStats(): Promise<StatsData> {
    return fetchApi<StatsData>("/api/stats");
  },

  getLogs(): Promise<LogEntry[]> {
    return fetchApi<LogEntry[]>("/api/logs");
  },
};
