import { useUploadStore } from "../../stores/upload-store";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export function UploadQueue() {
  const { queue, removeItem, clearCompleted } = useUploadStore();

  return (
    <div className="p-2">
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-xs font-semibold text-muted uppercase tracking-wider">
          Upload Queue
        </span>
        {queue.some((q) => q.status === "done") && (
          <button
            onClick={clearCompleted}
            className="text-xs text-muted hover:text-primary"
          >
            Clear done
          </button>
        )}
      </div>
      {queue.length === 0 && (
        <p className="px-2 text-xs text-muted">No files in queue.</p>
      )}
      {queue.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm hover:bg-sidebar-active group"
        >
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              item.status === "done" && "bg-emerald-500",
              item.status === "error" && "bg-red-500",
              item.status === "uploading" && "bg-blue-500",
              item.status === "pending" && "bg-gray-400",
            )}
          />
          <span className="truncate flex-1 text-secondary">
            {item.file.name}
          </span>
          <button
            onClick={() => removeItem(item.id)}
            className="opacity-0 group-hover:opacity-100 p-0.5 text-muted hover:text-primary"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
