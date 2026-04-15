import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useAppStore } from "../../stores/app-store";
import { api } from "../../lib/api";
import { MarkdownRenderer } from "../wiki/MarkdownRenderer";
import type { WikiPage } from "../../types";

export function RightPanel() {
  const { rightPanelSlug, closeRightPanel } = useAppStore();
  const [page, setPage] = useState<WikiPage | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!rightPanelSlug) {
      setPage(null);
      return;
    }
    setLoading(true);
    api
      .getWikiPage(rightPanelSlug)
      .then(setPage)
      .catch(() => setPage(null))
      .finally(() => setLoading(false));
  }, [rightPanelSlug]);

  return (
    <div className="h-full flex flex-col bg-primary">
      <div className="flex items-center justify-between px-3 py-2 border-b border-primary">
        <span className="text-sm font-medium truncate">
          {page?.title || rightPanelSlug || "Preview"}
        </span>
        <button
          onClick={closeRightPanel}
          className="p-1 rounded hover:bg-tertiary text-secondary"
        >
          <X size={14} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {loading && (
          <p className="text-secondary text-sm">Loading...</p>
        )}
        {!loading && page && <MarkdownRenderer content={page.content} />}
        {!loading && !page && rightPanelSlug && (
          <p className="text-secondary text-sm">Page not found.</p>
        )}
      </div>
    </div>
  );
}
