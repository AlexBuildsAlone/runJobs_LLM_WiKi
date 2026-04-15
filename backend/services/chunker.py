"""Text chunking – split large documents for LLM processing."""

from __future__ import annotations

import re

from config import MAX_CHUNK_SIZE

_HEADING_RE = re.compile(r"(?=^## )", re.MULTILINE)
_PARA_RE = re.compile(r"\n{2,}")
_SENT_RE = re.compile(r"(?<=[。！？.!?])\s*")

OVERLAP_CHARS = 500


def split(text: str, max_size: int | None = None) -> list[str]:
    """Split *text* into chunks of at most *max_size* bytes.

    Strategy (from coarsest to finest):
      1. Split on ``## `` headings
      2. Split on double-newline paragraphs
      3. Split on sentence boundaries

    Each chunk (except the first) is prefixed with ~500 chars of overlap
    from the previous chunk so context is preserved across boundaries.
    """
    if max_size is None:
        max_size = MAX_CHUNK_SIZE

    # Fast path: small enough already
    if len(text.encode("utf-8")) <= max_size:
        return [text]

    # --- Phase 1: heading split ---
    sections = _HEADING_RE.split(text)
    sections = [s for s in sections if s.strip()]

    chunks: list[str] = []
    for section in sections:
        if len(section.encode("utf-8")) <= max_size:
            chunks.append(section)
        else:
            # --- Phase 2: paragraph split ---
            paragraphs = _PARA_RE.split(section)
            for para in paragraphs:
                if len(para.encode("utf-8")) <= max_size:
                    chunks.append(para)
                else:
                    # --- Phase 3: sentence split ---
                    sentences = _SENT_RE.split(para)
                    chunks.extend(_merge_sentences(sentences, max_size))

    # Merge tiny consecutive chunks & add overlap
    return _add_overlap(chunks, max_size)


def _merge_sentences(sentences: list[str], max_size: int) -> list[str]:
    """Greedily merge sentences into chunks that fit *max_size*."""
    merged: list[str] = []
    buf = ""
    for sent in sentences:
        candidate = buf + sent if buf else sent
        if len(candidate.encode("utf-8")) <= max_size:
            buf = candidate
        else:
            if buf:
                merged.append(buf)
            buf = sent
    if buf:
        merged.append(buf)
    return merged


def _add_overlap(chunks: list[str], max_size: int) -> list[str]:
    """Prepend overlap from the previous chunk to each chunk."""
    if len(chunks) <= 1:
        return chunks

    result: list[str] = [chunks[0]]
    for i in range(1, len(chunks)):
        prev_tail = chunks[i - 1][-OVERLAP_CHARS:]
        candidate = prev_tail + "\n\n" + chunks[i]
        # If overlap makes it too big, skip overlap
        if len(candidate.encode("utf-8")) > max_size:
            result.append(chunks[i])
        else:
            result.append(candidate)
    return result
