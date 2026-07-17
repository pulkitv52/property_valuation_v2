from __future__ import annotations

import json
import logging
import threading
from datetime import datetime
from pathlib import Path
from typing import Any

from backend.src.config import settings

LOGGER = logging.getLogger(__name__)
FILE_LOCK = threading.Lock()


def get_history_index_path() -> Path:
    """Get the path to the upload history index file."""
    raw_dir = settings.raw_data_dir
    raw_dir.mkdir(parents=True, exist_ok=True)
    return raw_dir / "upload_history.json"


def get_history_detail_dir() -> Path:
    """Get the path to the directory storing detailed history outputs."""
    detail_dir = settings.processed_data_dir / "history"
    detail_dir.mkdir(parents=True, exist_ok=True)
    return detail_dir


def load_history_index() -> list[dict[str, Any]]:
    """Load the upload history index list."""
    index_file = get_history_index_path()
    with FILE_LOCK:
        if not index_file.exists():
            return []
        try:
            with open(index_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as exc:
            LOGGER.error("Failed to read history index: %s", exc)
            return []


def save_history_index(index_list: list[dict[str, Any]]) -> bool:
    """Save the upload history index list."""
    index_file = get_history_index_path()
    with FILE_LOCK:
        try:
            with open(index_file, "w", encoding="utf-8") as f:
                json.dump(index_list, f, indent=4)
            return True
        except Exception as exc:
            LOGGER.error("Failed to save history index: %s", exc)
            return False


def save_upload_history(
    filename: str, results: list[dict[str, Any]], summary: dict[str, Any]
) -> str:
    """
    Save the upload records to a detail file and append summary to the index.
    Returns the generated history ID.
    """
    now = datetime.now()
    timestamp_str = now.strftime("%Y%m%d_%H%M%S")
    clean_filename = Path(filename).stem.replace(" ", "_")
    history_id = f"{timestamp_str}_{clean_filename}"

    # 1. Save detailed output
    detail_dir = get_history_detail_dir()
    detail_file = detail_dir / f"{history_id}.json"
    detail_payload = {"results": results, "summary": summary}
    try:
        with open(detail_file, "w", encoding="utf-8") as f:
            json.dump(detail_payload, f)
        LOGGER.info("Saved detailed upload history to %s", detail_file)
    except Exception as exc:
        LOGGER.error("Failed to write history detail file: %s", exc)
        # Continue and try to index anyway or return empty

    # 2. Append to index
    index_list = load_history_index()
    index_record = {
        "id": history_id,
        "filename": filename,
        "timestamp": now.isoformat(),
        "row_count": len(results),
    }
    # Prepend to show latest first
    index_list.insert(0, index_record)
    save_history_index(index_list)

    return history_id


def get_upload_history_detail(history_id: str) -> dict[str, Any] | None:
    """Retrieve detailed predictions and summary for a given history run."""
    # Sanitize history_id to prevent directory traversal
    safe_id = Path(history_id).name
    detail_file = get_history_detail_dir() / f"{safe_id}.json"
    if not detail_file.exists():
        LOGGER.warning("History detail file not found: %s", detail_file)
        return None
    try:
        with open(detail_file, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as exc:
        LOGGER.error("Failed to read history detail file %s: %s", detail_file, exc)
        return None
