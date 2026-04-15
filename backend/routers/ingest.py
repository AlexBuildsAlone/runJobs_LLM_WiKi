"""POST /api/ingest – full ingest pipeline."""

from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, UploadFile, HTTPException

from config import RAW_DIR, MAX_FILE_SIZE, MODEL_HEAVY
from models import IngestResponse
from llm import call_llm, LLMError
from prompts.extract import EXTRACT_SYSTEM_PROMPT, build_extract_user_prompt
from prompts.compile import COMPILE_SYSTEM_PROMPT, build_compile_user_prompt
from services.chunker import split as split_text

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["ingest"])


@router.post("/ingest", response_model=IngestResponse)
async def ingest(file: UploadFile = File(...)):
    """Upload a source document and run the full ingest pipeline.

    Flow: de-dup → chunk → extract → compile → write pages → update indexes.
    """
    # --- 1. Read & validate ------------------------------------------------
    content_bytes = await file.read()
    if len(content_bytes) > MAX_FILE_SIZE:
        raise HTTPException(413, "File too large (max 20 MB)")

    text = content_bytes.decode("utf-8", errors="replace")
    sha256 = hashlib.sha256(content_bytes).hexdigest()
    source_title = file.filename or "untitled"

    # --- 2. De-duplicate ---------------------------------------------------
    from services.processed_log import ProcessedLog
    proc_log: ProcessedLog = _get_proc_log()

    if proc_log.find_by_sha256(sha256):
        return IngestResponse(
            status="skipped",
            source_sha256=sha256,
            message="Already ingested (duplicate SHA-256)",
        )

    # --- 3. Save raw file --------------------------------------------------
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    raw_path = RAW_DIR / f"{sha256[:12]}_{source_title}"
    raw_path.write_bytes(content_bytes)

    # --- 4. Run pipeline ---------------------------------------------------
    try:
        result = await run_ingest_pipeline(raw_path, text=text, sha256=sha256, title=source_title)
    except Exception as exc:
        logger.exception("Ingest pipeline failed for %s", source_title)
        raise HTTPException(500, f"Ingest failed: {exc}") from exc

    return result


async def run_ingest_pipeline(
    raw_path: Path,
    text: str | None = None,
    sha256: str | None = None,
    title: str | None = None,
) -> IngestResponse:
    """Core ingest pipeline – can be called from router or scheduler."""
    from services.wiki_store import WikiStore
    from services.processed_log import ProcessedLog
    from services.search import WikiSearcher
    from config import WIKI_DIR

    if text is None:
        text = raw_path.read_text(encoding="utf-8", errors="replace")
    if sha256 is None:
        sha256 = hashlib.sha256(raw_path.read_bytes()).hexdigest()
    if title is None:
        title = raw_path.name

    store = _get_store()
    proc_log = _get_proc_log()

    # --- Chunk -------------------------------------------------------------
    chunks = split_text(text)
    logger.info("Split %s into %d chunks", title, len(chunks))

    # --- Extract -----------------------------------------------------------
    all_extractions: list[str] = []
    for i, chunk in enumerate(chunks):
        user_prompt = build_extract_user_prompt(chunk, source_title=title, chunk_index=i)
        extraction = await call_llm(
            system_prompt=EXTRACT_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            model=MODEL_HEAVY,
        )
        all_extractions.append(extraction)

    combined_extractions = "\n\n".join(all_extractions)

    # --- Gather existing related pages for context -------------------------
    existing_parts: list[str] = []
    existing_pages = store.list_pages()
    # Send up to 10 most relevant existing pages as context
    for meta in existing_pages[:10]:
        content = store.read_page(meta["slug"])
        if content:
            existing_parts.append(f"--- {meta['slug']} ---\n{content}")
    existing_context = "\n\n".join(existing_parts) if existing_parts else ""

    # --- Compile -----------------------------------------------------------
    source_slug = f"sources/{_slugify(title)}"
    compile_prompt = build_compile_user_prompt(
        extractions=combined_extractions,
        existing_pages=existing_context,
        source_title=title,
        source_slug=source_slug,
    )
    compile_result = await call_llm(
        system_prompt=COMPILE_SYSTEM_PROMPT,
        user_prompt=compile_prompt,
        model=MODEL_HEAVY,
        max_tokens=8000,
    )

    # --- Parse JSON result -------------------------------------------------
    try:
        # Strip markdown code fences if present
        clean = compile_result.strip()
        if clean.startswith("```"):
            clean = clean.split("\n", 1)[1]
        if clean.endswith("```"):
            clean = clean.rsplit("```", 1)[0]
        data = json.loads(clean)
    except json.JSONDecodeError:
        logger.error("Failed to parse compile JSON: %s", compile_result[:500])
        raise LLMError("Compile step returned invalid JSON")

    updates = data.get("updates", [])
    created = 0
    updated = 0

    for entry in updates:
        slug = entry.get("slug", "")
        content = entry.get("content", "")
        action = entry.get("action", "create")
        if not slug or not content:
            continue
        if action == "update" and store.read_page(slug) is not None:
            store.update_page(slug, content)
            updated += 1
        else:
            store.write_page(slug, content)
            created += 1

    # --- Update indexes ----------------------------------------------------
    store.rebuild_category_indexes()
    store.rebuild_top_index()

    # --- Log processed -----------------------------------------------------
    proc_log.append({
        "sha256": sha256,
        "filename": title,
        "timestamp": datetime.utcnow().isoformat(),
        "pages_created": created,
        "pages_updated": updated,
        "chunks": len(chunks),
    })

    logger.info("Ingest complete: %s – %d created, %d updated", title, created, updated)

    return IngestResponse(
        status="ok",
        source_sha256=sha256,
        pages_created=created,
        pages_updated=updated,
        message=f"Processed {len(chunks)} chunks → {created} new, {updated} updated pages",
    )


# ---------------------------------------------------------------------------
# Helpers (lazy singletons via app state or module-level)
# ---------------------------------------------------------------------------

_store_instance = None
_proc_log_instance = None


def _get_store():
    global _store_instance
    if _store_instance is None:
        from config import WIKI_DIR
        from services.wiki_store import WikiStore
        _store_instance = WikiStore(WIKI_DIR)
    return _store_instance


def _get_proc_log():
    global _proc_log_instance
    if _proc_log_instance is None:
        from services.processed_log import ProcessedLog
        _proc_log_instance = ProcessedLog()
    return _proc_log_instance


def set_instances(store, proc_log):
    """Called from main.py lifespan to inject shared instances."""
    global _store_instance, _proc_log_instance
    _store_instance = store
    _proc_log_instance = proc_log


def _slugify(text: str) -> str:
    """Simple slug generation from a filename/title."""
    import re
    slug = re.sub(r"[^\w\s-]", "", text.lower())
    slug = re.sub(r"[\s_]+", "-", slug).strip("-")
    return slug[:80] or "untitled"
