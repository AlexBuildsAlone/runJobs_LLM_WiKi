import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { useChatStore } from "../../stores/chat-store";
import { useWikiStore } from "../../stores/wiki-store";
import { useAppStore } from "../../stores/app-store";
import { MarkdownRenderer } from "../wiki/MarkdownRenderer";
import { cn } from "../../lib/utils";

export function ChatView() {
  const { messages, streaming, sendQuery } = useChatStore();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const q = input.trim();
    if (!q || streaming) return;
    setInput("");
    sendQuery(q);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-muted">
            <div className="text-center">
              <p className="text-lg">Ask a question about your knowledge base</p>
              <p className="text-sm mt-1">The AI will search relevant pages and answer</p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "max-w-3xl",
              msg.role === "user" ? "ml-auto" : "mr-auto",
            )}
          >
            <div
              className={cn(
                "rounded-lg px-4 py-3",
                msg.role === "user"
                  ? "bg-accent text-white"
                  : "bg-secondary",
              )}
            >
              {msg.role === "assistant" ? (
                <MarkdownRenderer content={msg.content || "..."} />
              ) : (
                <p className="whitespace-pre-wrap">{msg.content}</p>
              )}
            </div>

            {/* Sources */}
            {msg.sources && msg.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                <span className="text-xs text-muted">Sources:</span>
                {msg.sources.map((src) => (
                  <SourceBadge key={src.slug} slug={src.slug} title={src.title} />
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-primary p-4">
        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            rows={1}
            className="flex-1 resize-none rounded-lg border border-primary bg-primary px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
          />
          <button
            onClick={handleSend}
            disabled={streaming || !input.trim()}
            className={cn(
              "p-2.5 rounded-lg transition-colors",
              streaming || !input.trim()
                ? "bg-tertiary text-muted cursor-not-allowed"
                : "bg-accent text-white hover:bg-[var(--accent-hover)]",
            )}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function SourceBadge({ slug, title }: { slug: string; title: string }) {
  const fetchPage = useWikiStore((s) => s.fetchPage);
  const setView = useAppStore((s) => s.setView);

  return (
    <button
      onClick={() => {
        fetchPage(slug);
        setView("wiki");
      }}
      className="px-2 py-0.5 text-xs rounded bg-accent-light text-accent hover:underline"
    >
      {title}
    </button>
  );
}
