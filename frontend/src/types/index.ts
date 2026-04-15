export type AppView =
  | "wiki"
  | "sources"
  | "search"
  | "chat"
  | "graph"
  | "lint"
  | "upload"
  | "backup"
  | "settings";

export interface WikiPage {
  slug: string;
  title: string;
  type: "entity" | "concept" | "source" | "comparison" | "timeline";
  content: string;
  tags: string[];
  related: string[];
  sources: string[];
  updated: string;
  created: string;
}

export interface WikiTreeNode {
  slug: string;
  title: string;
  type: string;
  children?: WikiTreeNode[];
}

export interface SearchResult {
  slug: string;
  title: string;
  type: string;
  snippet: string;
  score: number;
}

export interface QuerySource {
  slug: string;
  title: string;
  relevance: number;
}

export interface GraphNode {
  id: string;
  label: string;
  type: "entity" | "concept" | "source" | "comparison" | "timeline";
  community?: number;
  size?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight?: number;
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface LintIssue {
  type: string;
  severity: "error" | "warning" | "info";
  message: string;
  page?: string;
  slug?: string;
}

export interface LintReport {
  totalPages: number;
  totalIssues: number;
  issues: LintIssue[];
  checkedAt: string;
}

export interface IngestResult {
  success: boolean;
  filename: string;
  pagesCreated: string[];
  pagesUpdated: string[];
  error?: string;
}

export interface BackupManifest {
  version: string;
  createdAt: string;
  pageCount: number;
}

export interface StatsData {
  totalPages: number;
  byType: Record<string, number>;
  totalLinks: number;
  totalSources: number;
  lastUpdated: string;
}

export interface LogEntry {
  timestamp: string;
  level: "info" | "warn" | "error";
  message: string;
  details?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: QuerySource[];
  timestamp: string;
}

export interface UploadItem {
  id: string;
  file: File;
  status: "pending" | "uploading" | "done" | "error";
  progress: number;
  result?: IngestResult;
  error?: string;
}
