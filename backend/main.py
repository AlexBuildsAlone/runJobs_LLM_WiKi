"""FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from config import (
    AUTH_PASSWORD,
    DATA_DIR,
    WIKI_DIR,
)
from init_defaults import ensure_defaults

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan – initialise shared resources
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    # --- Startup -----------------------------------------------------------
    ensure_defaults()

    from services.wiki_store import WikiStore
    from services.search import WikiSearcher
    from services.processed_log import ProcessedLog
    from services.scheduler import setup_scheduler, shutdown_scheduler

    store = WikiStore(WIKI_DIR)
    searcher = WikiSearcher(WIKI_DIR)
    proc_log = ProcessedLog()

    # Inject shared instances into routers
    from routers import ingest as r_ingest, query as r_query, wiki as r_wiki
    from routers import lint as r_lint, system as r_system

    r_ingest.set_instances(store, proc_log)
    r_query.set_instances(searcher, store)
    r_wiki.set_instances(store, searcher)
    r_lint.set_instances(store)
    r_system.set_instances(store, proc_log)

    # Store on app.state for access from other places
    app.state.wiki_store = store
    app.state.searcher = searcher
    app.state.proc_log = proc_log

    setup_scheduler(app)
    logger.info("Application started – data dir: %s", DATA_DIR)

    yield

    # --- Shutdown ----------------------------------------------------------
    shutdown_scheduler()
    logger.info("Application shut down")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="LLM Wiki",
    version="0.1.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Simple password auth middleware
# ---------------------------------------------------------------------------

_AUTH_COOKIE_NAME = "wiki_auth"
_PUBLIC_PATHS = {"/api/health", "/docs", "/openapi.json", "/redoc"}


@app.middleware("http")
async def auth_middleware(request: Request, call_next):
    """If AUTH_PASSWORD is set, require it via cookie or X-Auth-Password header."""
    if not AUTH_PASSWORD:
        return await call_next(request)

    path = request.url.path

    # Allow public endpoints and static files
    if path in _PUBLIC_PATHS or not path.startswith("/api"):
        return await call_next(request)

    # Check cookie
    cookie_val = request.cookies.get(_AUTH_COOKIE_NAME, "")
    if cookie_val == AUTH_PASSWORD:
        return await call_next(request)

    # Check header
    header_val = request.headers.get("X-Auth-Password", "")
    if header_val == AUTH_PASSWORD:
        response = await call_next(request)
        # Set cookie for convenience
        response.set_cookie(_AUTH_COOKIE_NAME, AUTH_PASSWORD, httponly=True, max_age=86400 * 30)
        return response

    return JSONResponse(status_code=401, content={"detail": "Unauthorized"})


# ---------------------------------------------------------------------------
# Global exception handler
# ---------------------------------------------------------------------------

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)},
    )


# ---------------------------------------------------------------------------
# Register routers
# ---------------------------------------------------------------------------

from routers.ingest import router as ingest_router
from routers.query import router as query_router
from routers.wiki import router as wiki_router
from routers.lint import router as lint_router
from routers.fetch import router as fetch_router
from routers.graph import router as graph_router
from routers.backup import router as backup_router
from routers.system import router as system_router

app.include_router(ingest_router)
app.include_router(query_router)
app.include_router(wiki_router)
app.include_router(lint_router)
app.include_router(fetch_router)
app.include_router(graph_router)
app.include_router(backup_router)
app.include_router(system_router)

# ---------------------------------------------------------------------------
# Serve frontend static files (built SPA)
# ---------------------------------------------------------------------------

_frontend_dist = Path(__file__).parent / "frontend" / "dist"
if _frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=str(_frontend_dist), html=True), name="frontend")
