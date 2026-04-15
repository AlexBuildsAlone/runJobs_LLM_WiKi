import { useState, useCallback } from "react";
import { Upload, Link, FileUp } from "lucide-react";
import { useUploadStore } from "../../stores/upload-store";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";

export function UploadView() {
  const { queue, addFiles, processQueue, processing } = useUploadStore();
  const [dragOver, setDragOver] = useState(false);
  const [url, setUrl] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchResult, setFetchResult] = useState<string | null>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        /\.(pdf|md|txt)$/i.test(f.name),
      );
      if (files.length > 0) {
        addFiles(files);
      }
    },
    [addFiles],
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        addFiles(files);
        e.target.value = "";
      }
    },
    [addFiles],
  );

  const handleFetchUrl = async () => {
    if (!url.trim() || fetching) return;
    setFetching(true);
    setFetchResult(null);
    try {
      const result = await api.fetchUrl(url.trim());
      setFetchResult(
        result.success
          ? `Created: ${result.pagesCreated.join(", ")}`
          : `Error: ${result.error}`,
      );
      setUrl("");
    } catch (err) {
      setFetchResult(
        `Error: ${err instanceof Error ? err.message : "Fetch failed"}`,
      );
    } finally {
      setFetching(false);
    }
  };

  const handleStartUpload = () => {
    processQueue();
  };

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      <h1 className="text-xl font-bold">Upload Documents</h1>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "border-2 border-dashed rounded-lg p-10 text-center transition-colors",
          dragOver
            ? "border-accent bg-accent-light"
            : "border-primary hover:border-secondary",
        )}
      >
        <Upload size={32} className="mx-auto mb-3 text-muted" />
        <p className="text-sm text-secondary mb-2">
          Drag and drop files here, or click to select
        </p>
        <p className="text-xs text-muted mb-4">Supports PDF, Markdown, TXT</p>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-white text-sm cursor-pointer hover:bg-[var(--accent-hover)]">
          <FileUp size={14} />
          Choose Files
          <input
            type="file"
            multiple
            accept=".pdf,.md,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {/* URL Fetch */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-secondary">
          Or fetch from URL
        </h2>
        <div className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/article"
            className="flex-1 px-3 py-2 rounded-lg border border-primary bg-primary text-sm focus:outline-none focus:border-accent"
            onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
          />
          <button
            onClick={handleFetchUrl}
            disabled={fetching || !url.trim()}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors",
              fetching || !url.trim()
                ? "bg-tertiary text-muted cursor-not-allowed"
                : "bg-accent text-white hover:bg-[var(--accent-hover)]",
            )}
          >
            <Link size={14} />
            Fetch
          </button>
        </div>
        {fetchResult && (
          <p className="text-xs text-secondary">{fetchResult}</p>
        )}
      </div>

      {/* Queue */}
      {queue.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-secondary">
              Upload Queue ({queue.length})
            </h2>
            <button
              onClick={handleStartUpload}
              disabled={processing}
              className={cn(
                "px-3 py-1.5 rounded text-xs transition-colors",
                processing
                  ? "bg-tertiary text-muted"
                  : "bg-accent text-white hover:bg-[var(--accent-hover)]",
              )}
            >
              {processing ? "Processing..." : "Start Upload"}
            </button>
          </div>
          <div className="space-y-1.5">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-secondary text-sm"
              >
                <span className="flex-1 truncate">{item.file.name}</span>
                <span
                  className={cn(
                    "text-xs px-2 py-0.5 rounded",
                    item.status === "done" && "bg-emerald-100 text-emerald-700",
                    item.status === "error" && "bg-red-100 text-red-700",
                    item.status === "uploading" && "bg-blue-100 text-blue-700",
                    item.status === "pending" && "bg-tertiary text-muted",
                  )}
                >
                  {item.status}
                </span>
                {item.status === "uploading" && (
                  <div className="w-16 h-1.5 bg-tertiary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
