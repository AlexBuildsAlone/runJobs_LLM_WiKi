"""POST /api/fetch – fetch URL content and auto-ingest."""

from __future__ import annotations

import hashlib
import logging
import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException

from config import RAW_DIR
from models import FetchRequest, IngestResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["fetch"])


@router.post("/fetch", response_model=IngestResponse)
async def fetch_and_ingest(req: FetchRequest):
    """Fetch content from a URL using trafilatura, then run the ingest pipeline."""
    import trafilatura

    # --- 1. Download & extract text ----------------------------------------
    try:
        downloaded = trafilatura.fetch_url(req.url)
    except Exception as exc:
        raise HTTPException(502, f"Failed to fetch URL: {exc}") from exc

    if not downloaded:
        raise HTTPException(422, "Could not download content from URL")

    text = trafilatura.extract(
        downloaded,
        include_comments=False,
        include_tables=True,
        output_format="txt",
    )

    if not text or len(text.strip()) < 50:
        raise HTTPException(422, "Extracted content is too short or empty")

    title = req.title or req.url.split("/")[-1][:80] or "web-article"

    # --- 2. Save to raw/ ---------------------------------------------------
    content_bytes = text.encode("utf-8")
    sha256 = hashlib.sha256(content_bytes).hexdigest()

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    raw_path = RAW_DIR / f"{sha256[:12]}_{title}.txt"
    raw_path.write_bytes(content_bytes)

    # --- 3. Run ingest pipeline -------------------------------------------
    from routers.ingest import run_ingest_pipeline

    try:
        result = await run_ingest_pipeline(
            raw_path=raw_path,
            text=text,
            sha256=sha256,
            title=title,
        )
    except Exception as exc:
        logger.exception("Fetch+ingest failed for %s", req.url)
        raise HTTPException(500, f"Ingest failed: {exc}") from exc

    return result
