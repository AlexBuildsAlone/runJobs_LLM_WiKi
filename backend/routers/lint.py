"""POST /api/lint – wiki health check."""

from __future__ import annotations

import json
import logging

from fastapi import APIRouter, HTTPException

from config import WIKI_DIR, MODEL_LIGHT
from models import LintRequest, LintResponse
from llm import call_llm, LLMError
from prompts.lint import LINT_SYSTEM_PROMPT

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["lint"])


def _get_store():
    from services.wiki_store import WikiStore
    if not hasattr(_get_store, "_instance"):
        _get_store._instance = WikiStore(WIKI_DIR)
    return _get_store._instance


def set_instances(store):
    _get_store._instance = store


@router.post("/lint", response_model=LintResponse)
async def lint_wiki(req: LintRequest):
    """Run LLM-powered quality check on wiki pages."""
    store = _get_store()
    pages = store.list_pages()

    if not pages:
        return LintResponse(issues=[], summary="No pages to lint.")

    # Filter by scope if needed
    if req.scope != "all":
        pages = [p for p in pages if p["slug"].startswith(f"{req.scope}/")]

    if not pages:
        return LintResponse(issues=[], summary=f"No pages found in scope '{req.scope}'.")

    # Collect page contents (cap at 50 to stay within token limits)
    content_parts: list[str] = []
    for meta in pages[:50]:
        content = store.read_page(meta["slug"])
        if content:
            content_parts.append(f"--- {meta['slug']} ---\n{content}")

    user_prompt = "\n\n".join(content_parts)

    try:
        result = await call_llm(
            system_prompt=LINT_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            model=MODEL_LIGHT,
            max_tokens=4000,
        )
    except LLMError as exc:
        raise HTTPException(502, f"LLM call failed: {exc}") from exc

    # Parse JSON response
    try:
        clean = result.strip()
        if clean.startswith("```"):
            clean = clean.split("\n", 1)[1]
        if clean.endswith("```"):
            clean = clean.rsplit("```", 1)[0]
        data = json.loads(clean)
    except json.JSONDecodeError:
        logger.error("Lint LLM returned invalid JSON: %s", result[:500])
        return LintResponse(
            issues=[],
            summary="Lint check completed but LLM returned unparseable results.",
        )

    return LintResponse(
        issues=data.get("issues", []),
        summary=data.get("summary", ""),
    )
