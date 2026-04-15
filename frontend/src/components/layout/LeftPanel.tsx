import { useAppStore } from "../../stores/app-store";
import { WikiTree } from "../wiki/WikiTree";
import { ChatHistory } from "../chat/ChatHistory";
import { UploadQueue } from "../upload/UploadQueue";
import { SearchSidebar } from "../search/SearchSidebar";

export function LeftPanel() {
  const currentView = useAppStore((s) => s.currentView);

  return (
    <div className="h-full overflow-y-auto bg-secondary">
      {(currentView === "wiki" || currentView === "sources") && <WikiTree />}
      {currentView === "search" && <SearchSidebar />}
      {currentView === "chat" && <ChatHistory />}
      {currentView === "upload" && <UploadQueue />}
    </div>
  );
}
