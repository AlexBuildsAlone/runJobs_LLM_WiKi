"""Processed file log – tracks which sources have been ingested."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Optional

from config import PROCESSED_JSONL

logger = logging.getLogger(__name__)


class ProcessedLog:
    """Append-only log backed by a JSONL file."""

    def __init__(self, path: Path | None = None) -> None:
        self.path = path or PROCESSED_JSONL
        self._index: dict[str, dict] = {}  # sha256 -> record
        self._load()

    def _load(self) -> None:
        """Load existing records into memory."""
        if not self.path.is_file():
            return
        with open(self.path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    record = json.loads(line)
                    sha = record.get("sha256", "")
                    if sha:
                        self._index[sha] = record
                except json.JSONDecodeError:
                    logger.warning("Skipping malformed line in processed log")

    def find_by_sha256(self, sha256: str) -> Optional[dict]:
        """Look up a record by SHA-256 hash."""
        return self._index.get(sha256)

    def append(self, record: dict) -> None:
        """Append a record to disk and memory."""
        sha = record.get("sha256", "")
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.path, "a", encoding="utf-8") as f:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
        if sha:
            self._index[sha] = record

    def all_records(self) -> list[dict]:
        """Return all records."""
        return list(self._index.values())
