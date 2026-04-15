"""Environment variable management and path constants."""

import os
from pathlib import Path

# ---------------------------------------------------------------------------
# LLM / API
# ---------------------------------------------------------------------------
OPENAI_API_KEY: str = os.environ.get("OPENAI_API_KEY", "")
OPENAI_BASE_URL: str = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1")

MODEL_HEAVY: str = os.environ.get("MODEL_HEAVY", "claude-sonnet-4-20250514")
MODEL_LIGHT: str = os.environ.get("MODEL_LIGHT", "claude-sonnet-4-20250514")

LLM_TIMEOUT: int = int(os.environ.get("LLM_TIMEOUT", "120"))
LLM_MAX_RETRIES: int = int(os.environ.get("LLM_MAX_RETRIES", "2"))

# ---------------------------------------------------------------------------
# Wiki topic & language
# ---------------------------------------------------------------------------
WIKI_TOPIC: str = os.environ.get("WIKI_TOPIC", "LLM")
WIKI_LANGUAGE: str = os.environ.get("WIKI_LANGUAGE", "zh")

# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
AUTH_PASSWORD: str = os.environ.get("AUTH_PASSWORD", "")

# ---------------------------------------------------------------------------
# Dev mode
# ---------------------------------------------------------------------------
DEV_MODE: bool = bool(os.environ.get("WIKI_DEV_MODE", ""))

# ---------------------------------------------------------------------------
# Data directories
# ---------------------------------------------------------------------------
if DEV_MODE:
    DATA_DIR: Path = Path("./dev-data").resolve()
else:
    DATA_DIR: Path = Path(os.environ.get("DATA_DIR", "/data/wiki-store"))

RAW_DIR: Path = DATA_DIR / "raw"
WIKI_DIR: Path = DATA_DIR / "wiki"
OUTPUTS_DIR: Path = DATA_DIR / "outputs"
BACKUPS_DIR: Path = DATA_DIR / "backups"
PROCESSED_JSONL: Path = DATA_DIR / "processed.jsonl"
CONFIG_JSON: Path = DATA_DIR / "config.json"

# ---------------------------------------------------------------------------
# Wiki categories
# ---------------------------------------------------------------------------
WIKI_CATEGORIES: list[str] = [
    "entities",
    "concepts",
    "sources",
    "comparisons",
    "timelines",
]

# ---------------------------------------------------------------------------
# Size limits
# ---------------------------------------------------------------------------
MAX_CHUNK_SIZE: int = 50 * 1024          # 50 KB
MAX_FILE_SIZE: int = 20 * 1024 * 1024    # 20 MB
