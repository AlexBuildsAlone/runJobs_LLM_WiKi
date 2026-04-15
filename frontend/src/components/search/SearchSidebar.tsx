import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";

export function SearchSidebar() {
  const [query, setQuery] = useState("");
  const { searchResults, searchPages } = useWikiStore();
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const setView = useAppStore((s) => s.setView);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!query.trim()) return;
    timerRef.current = setTimeout(() => {
      searchPages(query);
    }, 300);
    return () => clearTimeout(timerRef.current);
  }, [query, searchPages]);

  return (
    <div className="p-2">
      <div className="relative mb-2">
        <Search
          size={12}
          className="absolute left-2 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search..."
          className="w-full pl-7 pr-2 py-1.5 rounded border border-primary bg-primary text-xs focus:outline-none focus:border-accent"
        />
      </div>
      <div className="space-y-0.5">
        {searchResults.map((r) => (
          <button
            key={r.slug}
            onClick={() => {
              fetchPage(r.slug);
              setView("wiki");
            }}
            className={cn(
              "w-full text-left px-2 py-1.5 text-xs rounded-sm hover:bg-sidebar-active truncate text-secondary",
            )}
          >
            {r.title}
          </button>
        ))}
      </div>
    </div>
  );
}
