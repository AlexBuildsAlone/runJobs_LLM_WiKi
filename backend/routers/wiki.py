"""Wiki page CRUD and browsing endpoints."""

from __future__ import annotations

import logging
from fastapi import APIRouter, HTTPException, Query

from config import WIKI_DIR

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/wiki", tags=["wiki"])


def _get_store():
    from services.wiki_store import WikiStore
    if not hasattr(_get_store, "_instance"):
        _get_store._instance = WikiStore(WIKI_DIR)
    return _get_store._instance


def _get_searcher():
    from services.search import WikiSearcher
    if not hasattr(_get_searcher, "_instance"):
        _get_searcher._instance = WikiSearcher(WIKI_DIR)
    return _get_searcher._instance


def set_instances(store, searcher):
    """Called from main.py lifespan to inject shared instances."""
    _get_store._instance = store
    _get_searcher._instance = searcher


@router.get("/tree")
async def wiki_tree():
    """Return the full file-tree structure for the frontend sidebar."""
    store = _get_store()
    return store.get_tree()


@router.get("/pages")
async def list_pages():
    """Return metadata for all wiki pages."""
    store = _get_store()
    return store.list_pages()


@router.get("/pages/{slug:path}")
async def get_page(slug: str):
    """Return the full content of a single wiki page."""
    store = _get_store()
    content = store.read_page(slug)
    if content is None:
        raise HTTPException(404, f"Page not found: {slug}")
    return {"slug": slug, "content": content}


@router.get("/search")
async def search_pages(q: str = Query(..., min_length=1)):
    """Keyword search across all wiki pages."""
    searcher = _get_searcher()
    results = searcher.search(q)
    return {"query": q, "results": results}
