import { useChatStore } from "../../stores/chat-store";
import { Trash2 } from "lucide-react";
import { cn } from "../../lib/utils";

export function ChatHistory() {
  const { messages, clearMessages } = useChatStore();
  const userMessages = messages.filter((m) => m.role === "user");

  return (
    <div className="p-2">
      <div className="flex items-center justify-between px-2 py-1.5">
        <span className="text-xs font-semibold text-muted uppercase tracking-wider">
          Chat History
        </span>
        {messages.length > 0 && (
          <button
            onClick={clearMessages}
            className="p-1 rounded text-muted hover:text-primary hover:bg-sidebar-active"
            title="Clear history"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
      {userMessages.length === 0 && (
        <p className="px-2 text-xs text-muted">No conversations yet.</p>
      )}
      {userMessages.map((msg, i) => (
        <div
          key={msg.id}
          className={cn(
            "px-2 py-1.5 text-sm rounded-sm truncate text-secondary hover:bg-sidebar-active cursor-default",
          )}
        >
          {i + 1}. {msg.content}
        </div>
      ))}
    </div>
  );
}
