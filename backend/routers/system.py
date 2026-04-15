"""System endpoints – health, stats, logs."""

from __future__ import annotations

import logging
from pathlib import Path

from fastapi import APIRouter

from config import DATA_DIR, WIKI_DIR, WIKI_CATEGORIES
from models import StatusResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["system"])


def _get_store():
    from services.wiki_store import WikiStore
    if not hasattr(_get_store, "_instance"):
        _get_store._instance = WikiStore(WIKI_DIR)
    return _get_store._instance


def _get_proc_log():
    from services.processed_log import ProcessedLog
    if not hasattr(_get_proc_log, "_instance"):
        _get_proc_log._instance = ProcessedLog()
    return _get_proc_log._instance


def set_instances(store, proc_log):
    _get_store._instance = store
    _get_proc_log._instance = proc_log


@router.get("/health")
async def health():
    """Simple health check."""
    return {"status": "ok"}


@router.get("/stats", response_model=StatusResponse)
async def stats():
    """Return knowledge base statistics."""
    store = _get_store()
    pages = store.list_pages()

    # Count by category
    categories: dict[str, int] = {}
    for cat in WIKI_CATEGORIES:
        categories[cat] = sum(1 for p in pages if p["slug"].startswith(f"{cat}/"))

    # Source count
    total_sources = sum(1 for p in pages if p.get("type") == "source")

    # Disk usage
    disk_bytes = 0
    if DATA_DIR.is_dir():
        for f in DATA_DIR.rglob("*"):
            if f.is_file():
                disk_bytes += f.stat().st_size
    disk_mb = round(disk_bytes / (1024 * 1024), 2)

    return StatusResponse(
        total_pages=len(pages),
        total_sources=total_sources,
        categories=categories,
        disk_usage_mb=disk_mb,
    )


@router.get("/logs")
async def logs(limit: int = 50):
    """Return recent ingest operation logs."""
    proc_log = _get_proc_log()
    records = proc_log.all_records()
    # Return most recent first
    return {"logs": list(reversed(records[-limit:]))}
