"""Simple keyword-based wiki search (in-memory, no external deps)."""

from __future__ import annotations

import math
import re
import logging
from collections import Counter, defaultdict
from pathlib import Path
from typing import Optional

import frontmatter

logger = logging.getLogger(__name__)

_CJK_RE = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]+")
_WORD_RE = re.compile(r"[a-zA-Z0-9]{2,}")

# Common stop words to filter out
_STOP_WORDS = frozenset({
    "the", "is", "at", "which", "on", "a", "an", "and", "or", "but",
    "in", "with", "to", "for", "of", "not", "no", "can", "had", "have",
    "was", "were", "are", "be", "been", "being", "do", "does", "did",
    "will", "would", "could", "should", "may", "might", "shall",
    "it", "its", "this", "that", "these", "those", "he", "she", "they",
    "them", "his", "her", "their", "my", "your", "our",
    "的", "了", "在", "是", "我", "有", "和", "就", "不", "人", "都",
    "一", "一个", "上", "也", "很", "到", "说", "要", "去", "你",
    "会", "着", "没有", "看", "好", "自己", "这",
})


def extract_keywords(text: str) -> list[str]:
    """Extract keywords: English words + CJK character n-grams."""
    text_lower = text.lower()

    # English words
    en_words = _WORD_RE.findall(text_lower)
    en_words = [w for w in en_words if w not in _STOP_WORDS]

    # CJK: extract continuous runs, then bigrams
    cjk_runs = _CJK_RE.findall(text_lower)
    cjk_tokens: list[str] = []
    for run in cjk_runs:
        if len(run) <= 3:
            cjk_tokens.append(run)
        else:
            for i in range(len(run) - 1):
                cjk_tokens.append(run[i : i + 2])

    return en_words + cjk_tokens


class WikiSearcher:
    """In-memory keyword search over wiki pages."""

    def __init__(self, wiki_dir: Path) -> None:
        self.wiki_dir = wiki_dir
        # slug -> {"title", "keywords", "content_preview", "type", "tags"}
        self._docs: dict[str, dict] = {}
        # keyword -> {slug: count}
        self._inverted: defaultdict[str, Counter] = defaultdict(Counter)
        self.rebuild_cache()

    def rebuild_cache(self) -> None:
        """Scan all wiki pages and build the inverted index."""
        self._docs.clear()
        self._inverted.clear()

        if not self.wiki_dir.is_dir():
            return

        for md_file in self.wiki_dir.rglob("*.md"):
            if md_file.name.startswith("_"):
                continue
            slug = str(md_file.relative_to(self.wiki_dir)).removesuffix(".md")
            try:
                post = frontmatter.load(str(md_file))
                title = post.metadata.get("title", slug)
                tags = post.metadata.get("tags", [])
                page_type = post.metadata.get("type", "")
                body = post.content
            except Exception:
                title = slug
                tags = []
                page_type = ""
                body = md_file.read_text(encoding="utf-8", errors="replace")

            # Build searchable text
            searchable = f"{title} {' '.join(tags)} {body}"
            keywords = extract_keywords(searchable)

            self._docs[slug] = {
                "title": title,
                "type": page_type,
                "tags": tags,
                "content_preview": body[:300],
                "keyword_count": len(keywords),
            }

            kw_counts = Counter(keywords)
            for kw, cnt in kw_counts.items():
                self._inverted[kw][slug] = cnt

        logger.info("Search index built: %d pages, %d unique keywords",
                     len(self._docs), len(self._inverted))

    def search(self, query: str, top_k: int = 8) -> list[dict]:
        """Search wiki pages by keyword relevance (TF-IDF-like scoring)."""
        query_kws = extract_keywords(query)
        if not query_kws:
            return []

        num_docs = max(len(self._docs), 1)
        scores: Counter = Counter()

        for kw in query_kws:
            posting = self._inverted.get(kw)
            if not posting:
                continue
            idf = math.log(num_docs / (1 + len(posting)))
            for slug, tf in posting.items():
                doc_len = max(self._docs[slug]["keyword_count"], 1)
                scores[slug] += (tf / doc_len) * idf

        results: list[dict] = []
        for slug, score in scores.most_common(top_k):
            doc = self._docs[slug]
            results.append({
                "slug": slug,
                "title": doc["title"],
                "type": doc["type"],
                "tags": doc["tags"],
                "preview": doc["content_preview"],
                "score": round(score, 4),
            })

        return results
