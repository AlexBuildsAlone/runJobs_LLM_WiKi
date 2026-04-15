"""Backup, restore, and Obsidian export endpoints."""

from __future__ import annotations

import logging
import tempfile
from pathlib import Path

from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import FileResponse

from config import DATA_DIR, WIKI_DIR
from services.backup_manager import create_backup, restore_backup, export_obsidian

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["backup"])


@router.get("/backup")
async def download_backup():
    """Create and download a full backup zip."""
    try:
        zip_path = create_backup(DATA_DIR)
    except Exception as exc:
        raise HTTPException(500, f"Backup failed: {exc}") from exc

    return FileResponse(
        path=str(zip_path),
        media_type="application/zip",
        filename=zip_path.name,
    )


@router.post("/restore")
async def restore_from_backup(file: UploadFile = File(...)):
    """Upload a backup zip and restore it."""
    content = await file.read()

    # Write to temp file
    tmp = Path(tempfile.mktemp(suffix=".zip"))
    tmp.write_bytes(content)

    try:
        restore_backup(tmp, DATA_DIR)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(500, f"Restore failed: {exc}") from exc
    finally:
        tmp.unlink(missing_ok=True)

    # Refresh in-memory state
    from routers.ingest import _get_store
    store = _get_store()
    store.refresh()

    return {"status": "ok", "message": "Backup restored successfully"}


@router.get("/export/obsidian")
async def download_obsidian_export():
    """Download wiki pages as an Obsidian-compatible vault zip."""
    try:
        zip_path = export_obsidian(WIKI_DIR)
    except Exception as exc:
        raise HTTPException(500, f"Export failed: {exc}") from exc

    return FileResponse(
        path=str(zip_path),
        media_type="application/zip",
        filename=zip_path.name,
    )
