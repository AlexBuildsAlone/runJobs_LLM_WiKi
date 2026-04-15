import { useEffect, useState } from "react";
import { FileText, ExternalLink } from "lucide-react";
import { api } from "../../lib/api";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { formatDate } from "../../lib/utils";
import type { LogEntry } from "../../types";

interface SourceDoc {
  filename: string;
  uploadedAt: string;
  status: "processed" | "pending" | "error";
  pagesGenerated: string[];
}

export function SourcesView() {
  const [sources, setSources] = useState<SourceDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const setView = useAppStore((s) => s.setView);

  useEffect(() => {
    // Derive source docs from logs or a dedicated endpoint
    // For now, fetch logs and extract ingest entries
    setLoading(true);
    api
      .getLogs()
      .then((logs: LogEntry[]) => {
        const docs: SourceDoc[] = logs
          .filter((log) => log.message.includes("ingest"))
          .map((log) => ({
            filename: log.details || "Unknown file",
            uploadedAt: log.timestamp,
            status: log.level === "error" ? "error" : "processed",
            pagesGenerated: [],
          }));
        setSources(docs);
      })
      .catch(() => setSources([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8">
        <p className="text-secondary">Loading sources...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <h1 className="text-xl font-bold">Source Documents</h1>

      {sources.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <FileText size={40} className="mx-auto mb-3 opacity-30" />
          <p>No source documents uploaded yet.</p>
          <button
            onClick={() => setView("upload")}
            className="mt-2 text-accent hover:underline text-sm"
          >
            Upload documents
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {sources.map((doc, i) => (
            <div
              key={i}
              className="flex items-center gap-4 px-4 py-3 rounded-lg border border-primary"
            >
              <FileText size={16} className="text-muted shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">
                  {doc.filename}
                </div>
                <div className="text-xs text-muted">
                  Uploaded: {formatDate(doc.uploadedAt)}
                </div>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded ${
                  doc.status === "processed"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                    : doc.status === "error"
                      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                }`}
              >
                {doc.status}
              </span>
              {doc.pagesGenerated.length > 0 && (
                <div className="flex gap-1">
                  {doc.pagesGenerated.map((slug) => (
                    <button
                      key={slug}
                      onClick={() => {
                        fetchPage(slug);
                        setView("wiki");
                      }}
                      className="text-xs text-accent hover:underline flex items-center gap-0.5"
                    >
                      <ExternalLink size={10} />
                      {slug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
