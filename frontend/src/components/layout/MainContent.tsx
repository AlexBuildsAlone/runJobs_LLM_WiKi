import { useAppStore } from "../../stores/app-store";
import { WikiPageView } from "../wiki/WikiPageView";
import { SourcesView } from "../sources/SourcesView";
import { SearchView } from "../search/SearchView";
import { ChatView } from "../chat/ChatView";
import { GraphView } from "../graph/GraphView";
import { LintView } from "../lint/LintView";
import { UploadView } from "../upload/UploadView";
import { BackupView } from "../backup/BackupView";
import { SettingsView } from "../settings/SettingsView";

export function MainContent() {
  const currentView = useAppStore((s) => s.currentView);

  return (
    <div className="h-full overflow-y-auto">
      {currentView === "wiki" && <WikiPageView />}
      {currentView === "sources" && <SourcesView />}
      {currentView === "search" && <SearchView />}
      {currentView === "chat" && <ChatView />}
      {currentView === "graph" && <GraphView />}
      {currentView === "lint" && <LintView />}
      {currentView === "upload" && <UploadView />}
      {currentView === "backup" && <BackupView />}
      {currentView === "settings" && <SettingsView />}
    </div>
  );
}
