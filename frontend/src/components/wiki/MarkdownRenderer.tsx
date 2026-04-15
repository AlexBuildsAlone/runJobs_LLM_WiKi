import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";

function preprocessWikilinks(content: string): string {
  return content.replace(/\[\[([^\]]+)\]\]/g, "[$1](wikilink://$1)");
}

export function MarkdownRenderer({ content }: { content: string }) {
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const openRightPanel = useAppStore((s) => s.openRightPanel);
  const processed = preprocessWikilinks(content);

  const components: Components = {
    a({ href, children }) {
      if (href?.startsWith("wikilink://")) {
        const slug = href.replace("wikilink://", "");
        return (
          <button
            onClick={() => fetchPage(slug)}
            onContextMenu={(e) => {
              e.preventDefault();
              openRightPanel(slug);
            }}
            className="text-accent hover:underline cursor-pointer font-medium"
          >
            {children}
          </button>
        );
      }
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          {children}
        </a>
      );
    },
    h1({ children }) {
      return <h1 className="text-2xl font-bold mt-6 mb-3">{children}</h1>;
    },
    h2({ children }) {
      return <h2 className="text-xl font-semibold mt-5 mb-2">{children}</h2>;
    },
    h3({ children }) {
      return <h3 className="text-lg font-semibold mt-4 mb-2">{children}</h3>;
    },
    p({ children }) {
      return <p className="mb-3 leading-relaxed">{children}</p>;
    },
    ul({ children }) {
      return <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>;
    },
    ol({ children }) {
      return <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>;
    },
    li({ children }) {
      return <li className="leading-relaxed">{children}</li>;
    },
    blockquote({ children }) {
      return (
        <blockquote className="border-l-3 border-accent pl-4 my-3 text-secondary italic">
          {children}
        </blockquote>
      );
    },
    code({ className, children }) {
      const isInline = !className;
      if (isInline) {
        return (
          <code className="px-1.5 py-0.5 rounded bg-tertiary text-sm font-mono">
            {children}
          </code>
        );
      }
      return (
        <code className={className}>
          {children}
        </code>
      );
    },
    pre({ children }) {
      return (
        <pre className="bg-tertiary rounded-lg p-4 overflow-x-auto mb-3 text-sm">
          {children}
        </pre>
      );
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto mb-3">
          <table className="min-w-full border border-primary text-sm">
            {children}
          </table>
        </div>
      );
    },
    th({ children }) {
      return (
        <th className="border border-primary px-3 py-1.5 bg-tertiary font-semibold text-left">
          {children}
        </th>
      );
    },
    td({ children }) {
      return (
        <td className="border border-primary px-3 py-1.5">{children}</td>
      );
    },
  };

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {processed}
    </ReactMarkdown>
  );
}
