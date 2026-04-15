import { useEffect } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { IconSidebar } from "./components/layout/IconSidebar";
import { LeftPanel } from "./components/layout/LeftPanel";
import { MainContent } from "./components/layout/MainContent";
import { RightPanel } from "./components/layout/RightPanel";
import { useAppStore } from "./stores/app-store";
import { useWikiStore } from "./stores/wiki-store";

export default function App() {
  const { rightPanelOpen, currentView } = useAppStore();
  const fetchTree = useWikiStore((s) => s.fetchTree);

  useEffect(() => {
    fetchTree();
  }, [fetchTree]);

  const hasLeftPanel = [
    "wiki",
    "sources",
    "search",
    "chat",
    "upload",
  ].includes(currentView);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-primary text-primary">
      <IconSidebar />
      <PanelGroup direction="horizontal" className="flex-1">
        {hasLeftPanel && (
          <>
            <Panel
              defaultSize={22}
              minSize={15}
              maxSize={35}
              className="border-r border-primary"
            >
              <LeftPanel />
            </Panel>
            <PanelResizeHandle className="w-1 hover:bg-accent transition-colors" />
          </>
        )}
        <Panel defaultSize={rightPanelOpen ? 50 : 78} minSize={30}>
          <MainContent />
        </Panel>
        {rightPanelOpen && (
          <>
            <PanelResizeHandle className="w-1 hover:bg-accent transition-colors" />
            <Panel defaultSize={28} minSize={20} maxSize={45} className="border-l border-primary">
              <RightPanel />
            </Panel>
          </>
        )}
      </PanelGroup>
    </div>
  );
}
