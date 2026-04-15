"""First-run initialisation – create directories, default schema, and indexes."""

from __future__ import annotations

import json
import logging
from datetime import date
from pathlib import Path

from config import (
    DATA_DIR,
    RAW_DIR,
    WIKI_DIR,
    OUTPUTS_DIR,
    BACKUPS_DIR,
    CONFIG_JSON,
    WIKI_CATEGORIES,
    WIKI_TOPIC,
    WIKI_LANGUAGE,
)

logger = logging.getLogger(__name__)


def ensure_defaults() -> None:
    """Create all required directories and seed files if they don't exist."""
    _create_dirs()
    _create_schema()
    _create_top_index()
    _create_category_indexes()
    _create_default_config()


# ---------------------------------------------------------------------------
# Directories
# ---------------------------------------------------------------------------

def _create_dirs() -> None:
    for d in [DATA_DIR, RAW_DIR, WIKI_DIR, OUTPUTS_DIR, BACKUPS_DIR]:
        d.mkdir(parents=True, exist_ok=True)
    for cat in WIKI_CATEGORIES:
        (WIKI_DIR / cat).mkdir(exist_ok=True)
    logger.info("Directory structure ensured under %s", DATA_DIR)


# ---------------------------------------------------------------------------
# schema.md
# ---------------------------------------------------------------------------

_SCHEMA_CONTENT = """\
---
title: Wiki Schema
---

# Wiki Page Types

This wiki uses the following page types. Every page must have a YAML
frontmatter block that includes `type`, `title`, `tags`, `related`,
`sources`, `created`, `updated`, and `confidence`.

## entity
Pages about people, organisations, products, or projects.
Directory: `entities/`

## concept
Pages about technical concepts, methods, theories, or frameworks.
Directory: `concepts/`

## source
Pages that summarise a specific information source (article, paper, video).
Directory: `sources/`

## comparison
Pages that compare two or more entities or concepts side-by-side.
Directory: `comparisons/`

## timeline
Pages that list chronological events for a topic.
Directory: `timelines/`

---

## Frontmatter Fields

| Field      | Type     | Required | Description                          |
|------------|----------|----------|--------------------------------------|
| type       | string   | yes      | One of the types above               |
| title      | string   | yes      | Human-readable page title            |
| tags       | list     | yes      | Categorisation tags                  |
| related    | list     | no       | Slugs of related pages               |
| sources    | list     | no       | Slugs of source-type pages           |
| created    | string   | yes      | ISO date of creation                 |
| updated    | string   | yes      | ISO date of last update              |
| confidence | string   | yes      | high / medium / low                  |
"""


def _create_schema() -> None:
    schema_path = WIKI_DIR / "schema.md"
    if not schema_path.exists():
        schema_path.write_text(_SCHEMA_CONTENT, encoding="utf-8")
        logger.info("Created default schema.md")


# ---------------------------------------------------------------------------
# Top-level index.md
# ---------------------------------------------------------------------------

def _create_top_index() -> None:
    index_path = WIKI_DIR / "index.md"
    if not index_path.exists():
        today = date.today().isoformat()
        lines = [
            f"# {WIKI_TOPIC} Wiki\n",
            f"Language: {WIKI_LANGUAGE}  ",
            f"Created: {today}\n",
        ]
        for cat in WIKI_CATEGORIES:
            lines.append(f"## {cat.title()}\n")
            lines.append(f"_No pages yet in {cat}/_\n")
        index_path.write_text("\n".join(lines), encoding="utf-8")
        logger.info("Created default index.md")


# ---------------------------------------------------------------------------
# Per-category _index.md
# ---------------------------------------------------------------------------

def _create_category_indexes() -> None:
    for cat in WIKI_CATEGORIES:
        idx = WIKI_DIR / cat / "_index.md"
        if not idx.exists():
            idx.write_text(f"# {cat.title()}\n\n_No pages yet._\n", encoding="utf-8")
    logger.info("Category _index.md files ensured")


# ---------------------------------------------------------------------------
# config.json
# ---------------------------------------------------------------------------

def _create_default_config() -> None:
    if not CONFIG_JSON.exists():
        config = {
            "wiki_topic": WIKI_TOPIC,
            "language": WIKI_LANGUAGE,
            "version": "0.1.0",
            "created": date.today().isoformat(),
        }
        CONFIG_JSON.parent.mkdir(parents=True, exist_ok=True)
        CONFIG_JSON.write_text(json.dumps(config, indent=2, ensure_ascii=False), encoding="utf-8")
        logger.info("Created default config.json")
