"""Pydantic request / response models."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Ingest
# ---------------------------------------------------------------------------

class IngestResponse(BaseModel):
    status: str = "ok"
    source_sha256: str = ""
    pages_created: int = 0
    pages_updated: int = 0
    message: str = ""


# ---------------------------------------------------------------------------
# Query
# ---------------------------------------------------------------------------

class QueryRequest(BaseModel):
    question: str
    stream: bool = False
    top_k: int = 8


class QueryResponse(BaseModel):
    answer: str
    sources: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Lint
# ---------------------------------------------------------------------------

class LintRequest(BaseModel):
    scope: str = "all"  # "all" | specific category


class LintResponse(BaseModel):
    issues: list[dict] = Field(default_factory=list)
    summary: str = ""


# ---------------------------------------------------------------------------
# Fetch
# ---------------------------------------------------------------------------

class FetchRequest(BaseModel):
    url: str
    title: str = ""


# ---------------------------------------------------------------------------
# Wiki page
# ---------------------------------------------------------------------------

class WikiPage(BaseModel):
    type: str = ""
    title: str = ""
    tags: list[str] = Field(default_factory=list)
    related: list[str] = Field(default_factory=list)
    sources: list[str] = Field(default_factory=list)
    created: Optional[str] = None
    updated: Optional[str] = None
    confidence: str = "medium"
    content: str = ""


# ---------------------------------------------------------------------------
# Knowledge graph
# ---------------------------------------------------------------------------

class GraphNode(BaseModel):
    id: str
    label: str
    type: str = ""
    community: int = 0
    size: int = 1


class GraphEdge(BaseModel):
    source: str
    target: str
    weight: float = 1.0


class GraphData(BaseModel):
    nodes: list[GraphNode] = Field(default_factory=list)
    edges: list[GraphEdge] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Backup
# ---------------------------------------------------------------------------

class BackupManifest(BaseModel):
    version: str = "1.0"
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    wiki_topic: str = ""
    language: str = "zh"
    stats: dict = Field(default_factory=dict)


# ---------------------------------------------------------------------------
# System / status
# ---------------------------------------------------------------------------

class StatusResponse(BaseModel):
    total_pages: int = 0
    total_sources: int = 0
    categories: dict = Field(default_factory=dict)
    disk_usage_mb: float = 0.0
