"""Wiki page storage – read, write, update, delete, and index operations."""

from __future__ import annotations

import logging
from datetime import date
from pathlib import Path
from typing import Optional

import frontmatter

from config import WIKI_CATEGORIES

logger = logging.getLogger(__name__)


class WikiStore:
    """Manages the wiki/ directory on disk."""

    def __init__(self, wiki_dir: Path) -> None:
        self.wiki_dir = wiki_dir
        self.wiki_dir.mkdir(parents=True, exist_ok=True)
        # Ensure category sub-dirs exist
        for cat in WIKI_CATEGORIES:
            (self.wiki_dir / cat).mkdir(exist_ok=True)
        self._page_cache: dict[str, dict] = {}
        self._scan()

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _scan(self) -> None:
        """Scan all .md files and build an in-memory index."""
        self._page_cache.clear()
        for md_file in self.wiki_dir.rglob("*.md"):
            if md_file.name.startswith("_"):
                continue
            slug = str(md_file.relative_to(self.wiki_dir)).removesuffix(".md")
            try:
                post = frontmatter.load(str(md_file))
                self._page_cache[slug] = {
                    "slug": slug,
                    "title": post.metadata.get("title", slug),
                    "type": post.metadata.get("type", ""),
                    "tags": post.metadata.get("tags", []),
                    "related": post.metadata.get("related", []),
                    "sources": post.metadata.get("sources", []),
                    "confidence": post.metadata.get("confidence", "medium"),
                }
            except Exception:
                logger.warning("Failed to parse frontmatter for %s", md_file)
                self._page_cache[slug] = {
                    "slug": slug,
                    "title": slug,
                    "type": "",
                    "tags": [],
                    "related": [],
                    "sources": [],
                    "confidence": "medium",
                }

    def _path_for(self, slug: str) -> Path:
        return self.wiki_dir / f"{slug}.md"

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def read_page(self, slug: str) -> Optional[str]:
        """Read full page content (frontmatter + body). Returns None if missing."""
        p = self._path_for(slug)
        if p.is_file():
            return p.read_text(encoding="utf-8")
        return None

    def write_page(self, slug: str, content: str) -> None:
        """Write a new page. Creates parent dirs as needed."""
        p = self._path_for(slug)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        # Update cache
        try:
            post = frontmatter.loads(content)
            self._page_cache[slug] = {
                "slug": slug,
                "title": post.metadata.get("title", slug),
                "type": post.metadata.get("type", ""),
                "tags": post.metadata.get("tags", []),
                "related": post.metadata.get("related", []),
                "sources": post.metadata.get("sources", []),
                "confidence": post.metadata.get("confidence", "medium"),
            }
        except Exception:
            self._page_cache[slug] = {"slug": slug, "title": slug, "type": "", "tags": [], "related": [], "sources": [], "confidence": "medium"}
        logger.info("Wrote page %s", slug)

    def update_page(self, slug: str, content: str) -> None:
        """Update an existing page (same as write but logs differently)."""
        self.write_page(slug, content)
        logger.info("Updated page %s", slug)

    def delete_page(self, slug: str) -> None:
        """Delete a page from disk and cache."""
        p = self._path_for(slug)
        if p.is_file():
            p.unlink()
        self._page_cache.pop(slug, None)
        logger.info("Deleted page %s", slug)

    def list_pages(self) -> list[dict]:
        """Return metadata for all pages."""
        return list(self._page_cache.values())

    def find_and_read(self, slug: str) -> Optional[str]:
        """Try to find and read a page, searching across categories if needed."""
        # Direct match
        content = self.read_page(slug)
        if content is not None:
            return content
        # Search in each category
        for cat in WIKI_CATEGORIES:
            content = self.read_page(f"{cat}/{slug}")
            if content is not None:
                return content
        return None

    def rebuild_category_indexes(self) -> None:
        """Rebuild _index.md for each category directory."""
        for cat in WIKI_CATEGORIES:
            cat_dir = self.wiki_dir / cat
            if not cat_dir.is_dir():
                continue
            pages_in_cat = [
                meta for meta in self._page_cache.values()
                if meta["slug"].startswith(f"{cat}/")
            ]
            pages_in_cat.sort(key=lambda m: m["title"])

            lines = [f"# {cat.title()}\n"]
            for meta in pages_in_cat:
                lines.append(f"- [[{meta['slug']}|{meta['title']}]]")
            lines.append("")

            (cat_dir / "_index.md").write_text("\n".join(lines), encoding="utf-8")

    def rebuild_top_index(self) -> None:
        """Rebuild the top-level index.md."""
        lines = ["# Wiki Index\n"]
        for cat in WIKI_CATEGORIES:
            pages_in_cat = [
                meta for meta in self._page_cache.values()
                if meta["slug"].startswith(f"{cat}/")
            ]
            lines.append(f"## {cat.title()} ({len(pages_in_cat)})\n")
            for meta in sorted(pages_in_cat, key=lambda m: m["title"]):
                lines.append(f"- [[{meta['slug']}|{meta['title']}]]")
            lines.append("")

        (self.wiki_dir / "index.md").write_text("\n".join(lines), encoding="utf-8")

    def get_tree(self) -> dict:
        """Return a tree structure suitable for frontend rendering."""
        tree: dict = {}
        for slug, meta in sorted(self._page_cache.items()):
            parts = slug.split("/")
            node = tree
            for part in parts[:-1]:
                node = node.setdefault(part, {})
            node[parts[-1]] = {
                "slug": slug,
                "title": meta["title"],
                "type": meta["type"],
            }
        return tree

    def refresh(self) -> None:
        """Re-scan disk and rebuild cache."""
        self._scan()
