"""Backup, restore, and Obsidian export utilities."""

from __future__ import annotations

import json
import logging
import shutil
import tempfile
import zipfile
from datetime import datetime
from pathlib import Path

from config import BACKUPS_DIR, WIKI_DIR, WIKI_TOPIC, WIKI_LANGUAGE
from models import BackupManifest

logger = logging.getLogger(__name__)


def create_backup(data_dir: Path) -> Path:
    """Create a full zip backup of the data directory.

    The zip includes a ``manifest.json`` with metadata and statistics.
    Returns the path to the created zip file.
    """
    BACKUPS_DIR.mkdir(parents=True, exist_ok=True)
    ts = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    zip_name = f"wiki-backup-{ts}.zip"
    zip_path = BACKUPS_DIR / zip_name

    # Gather stats
    wiki_dir = data_dir / "wiki"
    page_count = sum(1 for f in wiki_dir.rglob("*.md") if not f.name.startswith("_")) if wiki_dir.is_dir() else 0

    manifest = BackupManifest(
        version="1.0",
        timestamp=datetime.utcnow().isoformat(),
        wiki_topic=WIKI_TOPIC,
        language=WIKI_LANGUAGE,
        stats={"total_pages": page_count},
    )

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        # Write manifest
        zf.writestr("manifest.json", manifest.model_dump_json(indent=2))

        # Walk data_dir, skip the backups folder itself
        for file_path in data_dir.rglob("*"):
            if file_path.is_dir():
                continue
            rel = file_path.relative_to(data_dir)
            if str(rel).startswith("backups"):
                continue
            zf.write(file_path, str(rel))

    logger.info("Backup created: %s (%d pages)", zip_path, page_count)
    return zip_path


def restore_backup(zip_path: Path, data_dir: Path) -> None:
    """Validate and restore a backup zip to *data_dir*.

    The existing data directory content (except backups/) is replaced.
    """
    # Validate zip
    if not zipfile.is_zipfile(zip_path):
        raise ValueError("Invalid zip file")

    with zipfile.ZipFile(zip_path, "r") as zf:
        names = zf.namelist()
        if "manifest.json" not in names:
            raise ValueError("Backup zip missing manifest.json")

        manifest_raw = zf.read("manifest.json")
        manifest = json.loads(manifest_raw)
        logger.info("Restoring backup: topic=%s, timestamp=%s",
                     manifest.get("wiki_topic"), manifest.get("timestamp"))

        # Clear existing data (preserve backups/)
        for item in data_dir.iterdir():
            if item.name == "backups":
                continue
            if item.is_dir():
                shutil.rmtree(item)
            else:
                item.unlink()

        # Extract
        for name in names:
            if name.startswith("backups"):
                continue
            target = data_dir / name
            target.parent.mkdir(parents=True, exist_ok=True)
            if name.endswith("/"):
                target.mkdir(exist_ok=True)
            else:
                target.write_bytes(zf.read(name))

    logger.info("Backup restored to %s", data_dir)


def export_obsidian(wiki_dir: Path | None = None) -> Path:
    """Export wiki/ directory as a zip suitable for Obsidian vault import.

    Returns the path to the zip file.
    """
    wiki_dir = wiki_dir or WIKI_DIR
    BACKUPS_DIR.mkdir(parents=True, exist_ok=True)
    ts = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    zip_path = BACKUPS_DIR / f"obsidian-export-{ts}.zip"

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        if wiki_dir.is_dir():
            for file_path in wiki_dir.rglob("*.md"):
                rel = file_path.relative_to(wiki_dir)
                zf.write(file_path, str(rel))

    logger.info("Obsidian export created: %s", zip_path)
    return zip_path
