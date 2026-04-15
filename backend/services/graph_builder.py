"""Build knowledge graph data from wiki pages."""

from __future__ import annotations

import logging
import re
from pathlib import Path

import frontmatter
import networkx as nx

try:
    import community as community_louvain  # python-louvain
except ImportError:
    community_louvain = None  # type: ignore[assignment]

from config import WIKI_CATEGORIES

logger = logging.getLogger(__name__)

_WIKILINK_RE = re.compile(r"\[\[([^\]|]+)(?:\|[^\]]+)?\]\]")


def build_graph_data(wiki_dir: Path) -> dict:
    """Scan all wiki pages and build a graph with Louvain communities.

    Returns ``{"nodes": [...], "edges": [...], "communities": [...]}``.
    """
    if not wiki_dir.is_dir():
        return {"nodes": [], "edges": [], "communities": []}

    # Collect page metadata -------------------------------------------------
    pages: dict[str, dict] = {}  # slug -> meta
    for md_file in wiki_dir.rglob("*.md"):
        if md_file.name.startswith("_"):
            continue
        slug = str(md_file.relative_to(wiki_dir)).removesuffix(".md")
        try:
            post = frontmatter.load(str(md_file))
            meta = post.metadata
            body = post.content
        except Exception:
            meta = {}
            body = md_file.read_text(encoding="utf-8", errors="replace")

        pages[slug] = {
            "title": meta.get("title", slug),
            "type": meta.get("type", ""),
            "related": meta.get("related", []),
            "body": body,
        }

    if not pages:
        return {"nodes": [], "edges": [], "communities": []}

    # Build networkx graph --------------------------------------------------
    G = nx.Graph()

    for slug, info in pages.items():
        G.add_node(slug, label=info["title"], type=info["type"])

    edge_weights: dict[tuple[str, str], float] = {}

    for slug, info in pages.items():
        # Edges from `related` frontmatter field
        for rel in info["related"]:
            if rel in pages:
                key = tuple(sorted([slug, rel]))  # type: ignore[arg-type]
                edge_weights[key] = edge_weights.get(key, 0) + 1.0  # type: ignore[index]

        # Edges from [[wikilink]] in body
        for match in _WIKILINK_RE.finditer(info["body"]):
            target = match.group(1).strip()
            if target in pages:
                key = tuple(sorted([slug, target]))  # type: ignore[arg-type]
                edge_weights[key] = edge_weights.get(key, 0) + 0.5  # type: ignore[index]

    for (a, b), w in edge_weights.items():
        G.add_edge(a, b, weight=w)

    # Louvain community detection -------------------------------------------
    partition: dict[str, int] = {}
    if community_louvain is not None and len(G.nodes) > 0:
        try:
            partition = community_louvain.best_partition(G)
        except Exception:
            logger.warning("Louvain community detection failed, skipping")

    # Assemble output -------------------------------------------------------
    nodes = []
    for slug in G.nodes:
        info = pages.get(slug, {})
        nodes.append({
            "id": slug,
            "label": info.get("title", slug),
            "type": info.get("type", ""),
            "community": partition.get(slug, 0),
            "size": G.degree(slug) + 1,
        })

    edges = []
    for a, b, data in G.edges(data=True):
        edges.append({
            "source": a,
            "target": b,
            "weight": data.get("weight", 1.0),
        })

    communities = sorted(set(partition.values())) if partition else []

    return {"nodes": nodes, "edges": edges, "communities": communities}
