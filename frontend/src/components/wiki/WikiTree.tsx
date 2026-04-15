import { useState } from "react";
import { ChevronRight, ChevronDown, FileText, Folder } from "lucide-react";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";
import type { WikiTreeNode } from "../../types";

function TreeNode({ node, depth = 0 }: { node: WikiTreeNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const openRightPanel = useAppStore((s) => s.openRightPanel);
  const currentPage = useWikiStore((s) => s.currentPage);
  const hasChildren = node.children && node.children.length > 0;
  const isActive = currentPage?.slug === node.slug;

  const handleClick = () => {
    if (hasChildren) {
      setExpanded(!expanded);
    } else {
      fetchPage(node.slug);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!hasChildren) {
      openRightPanel(node.slug);
    }
  };

  return (
    <div>
      <button
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        className={cn(
          "flex items-center gap-1.5 w-full px-2 py-1 text-sm text-left rounded-sm transition-colors hover:bg-sidebar-active",
          isActive && "bg-accent-light text-accent",
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown size={14} className="shrink-0 text-muted" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-muted" />
          )
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {hasChildren ? (
          <Folder size={14} className="shrink-0 text-muted" />
        ) : (
          <FileText size={14} className="shrink-0 text-muted" />
        )}
        <span className="truncate">{node.title}</span>
      </button>
      {expanded && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <TreeNode key={child.slug} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function WikiTree() {
  const { tree, loading } = useWikiStore();

  return (
    <div className="p-2">
      <div className="px-2 py-1.5 text-xs font-semibold text-muted uppercase tracking-wider">
        Knowledge Base
      </div>
      {loading && <p className="px-2 text-xs text-muted">Loading...</p>}
      {tree.map((node) => (
        <TreeNode key={node.slug} node={node} />
      ))}
      {!loading && tree.length === 0 && (
        <p className="px-2 text-xs text-muted">No pages yet. Upload documents to get started.</p>
      )}
    </div>
  );
}
