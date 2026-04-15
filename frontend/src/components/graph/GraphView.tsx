import { useEffect, useMemo, useCallback } from "react";
import { SigmaContainer, useLoadGraph, useSigma } from "@react-sigma/core";
import "@react-sigma/core/lib/style.css";
import Graph from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import louvain from "graphology-communities-louvain";
import { useGraphStore } from "../../stores/graph-store";
import { useAppStore } from "../../stores/app-store";
import { cn } from "../../lib/utils";

const TYPE_COLORS: Record<string, string> = {
  entity: "#3b82f6",
  concept: "#10b981",
  source: "#f59e0b",
  comparison: "#8b5cf6",
  timeline: "#6b7280",
};

const COMMUNITY_PALETTE = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#f97316",
  "#ec4899",
  "#14b8a6",
  "#a855f7",
];

function GraphLoader() {
  const { graphData, colorMode } = useGraphStore();
  const loadGraph = useLoadGraph();

  useEffect(() => {
    if (!graphData) return;

    const graph = new Graph();

    graphData.nodes.forEach((node) => {
      graph.addNode(node.id, {
        label: node.label,
        size: node.size || 8,
        color: TYPE_COLORS[node.type] || "#6b7280",
        x: Math.random() * 100,
        y: Math.random() * 100,
        type: node.type,
      });
    });

    graphData.edges.forEach((edge, i) => {
      if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
        graph.addEdge(edge.source, edge.target, {
          weight: edge.weight || 1,
          label: edge.label,
          key: `edge-${i}`,
          size: 1,
          color: "#9ca3af44",
        });
      }
    });

    // Apply ForceAtlas2 layout
    forceAtlas2.assign(graph, {
      iterations: 100,
      settings: {
        gravity: 1,
        scalingRatio: 2,
        barnesHutOptimize: true,
      },
    });

    // Community detection for color mode
    if (colorMode === "community") {
      try {
        const communities = louvain(graph);
        graph.forEachNode((node, attrs) => {
          const communityId = communities[node] || 0;
          graph.setNodeAttribute(
            node,
            "color",
            COMMUNITY_PALETTE[communityId % COMMUNITY_PALETTE.length],
          );
          void attrs;
        });
      } catch {
        // louvain may fail on disconnected graphs, keep type colors
      }
    }

    loadGraph(graph);
  }, [graphData, colorMode, loadGraph]);

  return null;
}

function GraphEvents() {
  const sigma = useSigma();
  const { selectNode } = useGraphStore();
  const { openRightPanel } = useAppStore();

  useEffect(() => {
    const handleClickNode = ({ node }: { node: string }) => {
      selectNode(node);
      openRightPanel(node);
    };

    sigma.on("clickNode", handleClickNode);

    return () => {
      sigma.off("clickNode", handleClickNode);
    };
  }, [sigma, selectNode, openRightPanel]);

  return null;
}

export function GraphView() {
  const { graphData, loading, colorMode, fetchGraph, setColorMode } =
    useGraphStore();

  useEffect(() => {
    if (!graphData) {
      fetchGraph();
    }
  }, [graphData, fetchGraph]);

  const stats = useMemo(() => {
    if (!graphData) return { pages: 0, links: 0 };
    return { pages: graphData.nodes.length, links: graphData.edges.length };
  }, [graphData]);

  const handleRefresh = useCallback(() => {
    fetchGraph();
  }, [fetchGraph]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted">
        Loading graph data...
      </div>
    );
  }

  if (!graphData || graphData.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted">
        <div className="text-center">
          <p>No graph data available.</p>
          <button
            onClick={handleRefresh}
            className="mt-2 text-accent hover:underline text-sm"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full">
      {/* Controls */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        <span className="text-xs text-muted bg-primary/80 px-2 py-1 rounded">
          {stats.pages} pages, {stats.links} links
        </span>
        <button
          onClick={() => setColorMode(colorMode === "type" ? "community" : "type")}
          className={cn(
            "text-xs px-2 py-1 rounded transition-colors",
            "bg-primary/80 hover:bg-tertiary text-secondary",
          )}
        >
          Color: {colorMode === "type" ? "Type" : "Community"}
        </button>
        <button
          onClick={handleRefresh}
          className="text-xs px-2 py-1 rounded bg-primary/80 hover:bg-tertiary text-secondary"
        >
          Refresh
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-10 bg-primary/90 rounded-lg p-3 border border-primary">
        <div className="text-xs font-semibold text-muted mb-1.5">Legend</div>
        <div className="space-y-1">
          {Object.entries(TYPE_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-2 text-xs">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="capitalize text-secondary">{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sigma container */}
      <SigmaContainer
        style={{ width: "100%", height: "100%" }}
        settings={{
          defaultEdgeType: "line",
          labelRenderedSizeThreshold: 6,
          labelDensity: 0.07,
          labelGridCellSize: 60,
          renderEdgeLabels: false,
          defaultNodeColor: "#6b7280",
        }}
      >
        <GraphLoader />
        <GraphEvents />
      </SigmaContainer>
    </div>
  );
}
