"""APScheduler integration – periodic background jobs."""

from __future__ import annotations

import hashlib
import logging
from pathlib import Path

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from config import RAW_DIR, DATA_DIR

logger = logging.getLogger(__name__)

_scheduler: AsyncIOScheduler | None = None


def setup_scheduler(app) -> None:  # noqa: ANN001 – FastAPI app
    """Create and start the APScheduler, storing it on the app state."""
    global _scheduler
    _scheduler = AsyncIOScheduler()

    # Scan raw/ for new files every 30 minutes
    _scheduler.add_job(auto_ingest_job, "interval", minutes=30, id="auto_ingest")

    # Weekly lint check – every Sunday 03:00
    _scheduler.add_job(weekly_lint_job, "cron", day_of_week="sun", hour=3, id="weekly_lint")

    _scheduler.start()
    app.state.scheduler = _scheduler
    logger.info("Scheduler started with %d jobs", len(_scheduler.get_jobs()))


async def auto_ingest_job() -> None:
    """Scan raw/ directory for new (unprocessed) files and ingest them.

    This is intentionally a lightweight trigger – the heavy lifting is
    done by the ingest router / pipeline.
    """
    from services.processed_log import ProcessedLog

    log = ProcessedLog()
    if not RAW_DIR.is_dir():
        return

    new_files: list[Path] = []
    for f in sorted(RAW_DIR.iterdir()):
        if f.is_dir() or f.name.startswith("."):
            continue
        sha = hashlib.sha256(f.read_bytes()).hexdigest()
        if log.find_by_sha256(sha) is None:
            new_files.append(f)

    if not new_files:
        logger.info("auto_ingest: no new files in raw/")
        return

    logger.info("auto_ingest: found %d new files, queuing ingest", len(new_files))

    # Lazy import to avoid circular deps
    from routers.ingest import run_ingest_pipeline

    for f in new_files:
        try:
            await run_ingest_pipeline(f)
        except Exception:
            logger.exception("auto_ingest: failed to process %s", f.name)


async def weekly_lint_job() -> None:
    """Run a lint check and log results."""
    from services.wiki_store import WikiStore
    from config import WIKI_DIR

    logger.info("weekly_lint: starting lint check")
    store = WikiStore(WIKI_DIR)
    pages = store.list_pages()

    if not pages:
        logger.info("weekly_lint: no pages to lint")
        return

    # Collect all page contents for lint
    all_content_parts: list[str] = []
    for meta in pages[:50]:  # cap to avoid token limit
        content = store.read_page(meta["slug"])
        if content:
            all_content_parts.append(f"--- {meta['slug']} ---\n{content}")

    from llm import call_llm
    from prompts.lint import LINT_SYSTEM_PROMPT

    try:
        result = await call_llm(
            system_prompt=LINT_SYSTEM_PROMPT,
            user_prompt="\n\n".join(all_content_parts),
        )
        logger.info("weekly_lint result: %s", result[:500])
    except Exception:
        logger.exception("weekly_lint: LLM call failed")


def shutdown_scheduler() -> None:
    """Gracefully shut down the scheduler."""
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("Scheduler shut down")
