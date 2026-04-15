import { useWikiStore } from "../../stores/wiki-store";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { formatDate } from "../../lib/utils";
import { BookOpen, Tag, Link2, Clock } from "lucide-react";

const typeColors: Record<string, string> = {
  entity: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  concept: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  source: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  comparison: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  timeline: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300",
};

export function WikiPageView() {
  const { currentPage, loading } = useWikiStore();

  if (loading) {
    return (
      <div className="p-8">
        <p className="text-secondary">Loading page...</p>
      </div>
    );
  }

  if (!currentPage) {
    return (
      <div className="flex items-center justify-center h-full text-muted">
        <div className="text-center">
          <BookOpen size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg">Select a page from the sidebar</p>
          <p className="text-sm mt-1">or use search to find content</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-muted mb-4">
        <span>{currentPage.type}</span>
        <span>/</span>
        <span>{currentPage.slug}</span>
      </div>

      {/* Title & Meta */}
      <h1 className="text-2xl font-bold mb-3">{currentPage.title}</h1>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span
          className={`px-2 py-0.5 rounded text-xs font-medium ${typeColors[currentPage.type] || ""}`}
        >
          {currentPage.type}
        </span>

        {currentPage.tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-tertiary text-secondary"
          >
            <Tag size={10} />
            {tag}
          </span>
        ))}

        {currentPage.updated && (
          <span className="flex items-center gap-1 text-xs text-muted ml-auto">
            <Clock size={10} />
            {formatDate(currentPage.updated)}
          </span>
        )}
      </div>

      {/* Related pages */}
      {currentPage.related.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-6">
          <span className="text-xs text-muted flex items-center gap-1">
            <Link2 size={10} /> Related:
          </span>
          {currentPage.related.map((slug) => (
            <RelatedLink key={slug} slug={slug} />
          ))}
        </div>
      )}

      {/* Content */}
      <div className="prose-container">
        <MarkdownRenderer content={currentPage.content} />
      </div>

      {/* Sources */}
      {currentPage.sources.length > 0 && (
        <div className="mt-8 pt-4 border-t border-primary">
          <h3 className="text-sm font-semibold text-secondary mb-2">Sources</h3>
          <ul className="space-y-1">
            {currentPage.sources.map((src, i) => (
              <li key={i} className="text-sm text-muted">
                {src}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function RelatedLink({ slug }: { slug: string }) {
  const fetchPage = useWikiStore((s) => s.fetchPage);

  return (
    <button
      onClick={() => fetchPage(slug)}
      className="px-2 py-0.5 text-xs rounded bg-accent-light text-accent hover:underline"
    >
      {slug}
    </button>
  );
}
