import {
  BookOpen,
  FileText,
  Search,
  MessageSquare,
  Network,
  AlertTriangle,
  Upload,
  Archive,
  Settings,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";
import type { AppView } from "../../types";

const navItems: { view: AppView; icon: typeof BookOpen; label: string }[] = [
  { view: "wiki", icon: BookOpen, label: "Wiki" },
  { view: "sources", icon: FileText, label: "Sources" },
  { view: "search", icon: Search, label: "Search" },
  { view: "chat", icon: MessageSquare, label: "Chat" },
  { view: "graph", icon: Network, label: "Graph" },
  { view: "lint", icon: AlertTriangle, label: "Lint" },
  { view: "upload", icon: Upload, label: "Upload" },
  { view: "backup", icon: Archive, label: "Backup" },
  { view: "settings", icon: Settings, label: "Settings" },
];

const themeIcons = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

export function IconSidebar() {
  const { currentView, setView, theme, toggleTheme } = useAppStore();
  const ThemeIcon = themeIcons[theme];

  return (
    <div className="flex flex-col items-center w-10 bg-sidebar border-r border-primary py-2 shrink-0">
      <div className="flex flex-col gap-1 flex-1">
        {navItems.map(({ view, icon: Icon, label }) => (
          <button
            key={view}
            onClick={() => setView(view)}
            title={label}
            className={cn(
              "w-8 h-8 flex items-center justify-center rounded-md transition-colors",
              currentView === view
                ? "bg-sidebar-active text-accent"
                : "text-secondary hover:text-primary hover:bg-sidebar-active",
            )}
          >
            <Icon size={18} />
          </button>
        ))}
      </div>
      <button
        onClick={toggleTheme}
        title={`Theme: ${theme}`}
        className="w-8 h-8 flex items-center justify-center rounded-md text-secondary hover:text-primary hover:bg-sidebar-active transition-colors"
      >
        <ThemeIcon size={18} />
      </button>
    </div>
  );
}
