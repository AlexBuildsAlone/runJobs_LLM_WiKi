"""POST /api/query – search wiki + LLM answer with optional SSE streaming."""

from __future__ import annotations

import json
import logging

from fastapi import APIRouter, Request, HTTPException
from sse_starlette.sse import EventSourceResponse

from config import MODEL_LIGHT, WIKI_DIR
from models import QueryRequest, QueryResponse
from llm import call_llm, call_llm_stream
from prompts.query import QUERY_SYSTEM_PROMPT

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["query"])


def _get_searcher():
    from services.search import WikiSearcher
    # Lazy singleton – will be replaced by main.py lifespan injection
    if not hasattr(_get_searcher, "_instance"):
        _get_searcher._instance = WikiSearcher(WIKI_DIR)
    return _get_searcher._instance


def _get_store():
    from services.wiki_store import WikiStore
    if not hasattr(_get_store, "_instance"):
        _get_store._instance = WikiStore(WIKI_DIR)
    return _get_store._instance


def set_instances(searcher, store):
    """Called from main.py lifespan to inject shared instances."""
    _get_searcher._instance = searcher
    _get_store._instance = store


@router.post("/query")
async def query(req: QueryRequest, request: Request):
    """Answer a question using wiki content.

    If ``req.stream`` is True, returns an SSE event stream.
    Otherwise returns a JSON ``QueryResponse``.
    """
    searcher = _get_searcher()
    store = _get_store()

    # --- Search for relevant pages -----------------------------------------
    hits = searcher.search(req.question, top_k=req.top_k)
    if not hits:
        if req.stream:
            async def _empty():
                yield {"data": json.dumps({"answer": "Wiki 知识库中暂无与此问题直接相关的内容。", "sources": []})}
            return EventSourceResponse(_empty())
        return QueryResponse(
            answer="Wiki 知识库中暂无与此问题直接相关的内容。建议添加相关来源以扩充知识库。",
            sources=[],
        )

    # --- Build context from top hits ---------------------------------------
    context_parts: list[str] = []
    source_slugs: list[str] = []
    for hit in hits:
        content = store.read_page(hit["slug"])
        if content:
            context_parts.append(f"--- [[{hit['slug']}]] ---\n{content}")
            source_slugs.append(hit["slug"])

    context = "\n\n".join(context_parts)
    user_prompt = f"""以下是从 Wiki 知识库中检索到的相关页面：

{context}

--- 用户问题 ---
{req.question}
"""

    # --- Stream or sync ----------------------------------------------------
    if req.stream:
        async def _stream_events():
            full_answer = ""
            async for token in call_llm_stream(
                system_prompt=QUERY_SYSTEM_PROMPT,
                user_prompt=user_prompt,
                model=MODEL_LIGHT,
            ):
                full_answer += token
                yield {"data": json.dumps({"token": token}, ensure_ascii=False)}
            # Final event with full answer + sources
            yield {"data": json.dumps({
                "done": True,
                "answer": full_answer,
                "sources": source_slugs,
            }, ensure_ascii=False)}

        return EventSourceResponse(_stream_events())

    # Synchronous response
    answer = await call_llm(
        system_prompt=QUERY_SYSTEM_PROMPT,
        user_prompt=user_prompt,
        model=MODEL_LIGHT,
    )

    return QueryResponse(answer=answer, sources=source_slugs)
