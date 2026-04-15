"""GET /api/graph – knowledge graph data."""

from __future__ import annotations

from fastapi import APIRouter

from config import WIKI_DIR
from services.graph_builder import build_graph_data

router = APIRouter(prefix="/api", tags=["graph"])


@router.get("/graph")
async def get_graph():
    """Return nodes and edges for the knowledge graph visualization."""
    return build_graph_data(WIKI_DIR)
