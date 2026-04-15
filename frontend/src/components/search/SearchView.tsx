import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";

const typeColors: Record<string, string> = {
  entity: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  concept: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  source: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  comparison: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  timeline: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300",
};

export function SearchView() {
  const [query, setQuery] = useState("");
  const { searchResults, loading, searchPages } = useWikiStore();
  const { setView } = useAppStore();
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!query.trim()) return;
    timerRef.current = setTimeout(() => {
      searchPages(query);
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [query, searchPages]);

  const handleSelect = (slug: string) => {
    fetchPage(slug);
    setView("wiki");
  };

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-4">
      <div className="relative">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search pages..."
          autoFocus
          className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-primary bg-primary text-sm focus:outline-none focus:border-accent"
        />
      </div>

      {loading && <p className="text-sm text-muted">Searching...</p>}

      <div className="space-y-1.5">
        {searchResults.map((result) => (
          <button
            key={result.slug}
            onClick={() => handleSelect(result.slug)}
            className="w-full text-left px-4 py-3 rounded-lg border border-primary hover:bg-secondary transition-colors"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-sm">{result.title}</span>
              <span
                className={cn(
                  "text-xs px-1.5 py-0.5 rounded",
                  typeColors[result.type] || "bg-tertiary text-muted",
                )}
              >
                {result.type}
              </span>
            </div>
            <p className="text-xs text-secondary line-clamp-2">
              {result.snippet}
            </p>
          </button>
        ))}
      </div>

      {!loading && query.trim() && searchResults.length === 0 && (
        <p className="text-center text-sm text-muted py-8">
          No results found for "{query}"
        </p>
      )}
    </div>
  );
}
