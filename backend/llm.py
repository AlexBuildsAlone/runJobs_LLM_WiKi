"""LLM call wrappers with retry, rate-limit handling, and streaming."""

from __future__ import annotations

import asyncio
import logging
from typing import AsyncGenerator

import httpx

from config import (
    OPENAI_API_KEY,
    OPENAI_BASE_URL,
    MODEL_HEAVY,
    LLM_MAX_RETRIES,
    LLM_TIMEOUT,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Custom exceptions
# ---------------------------------------------------------------------------

class LLMError(Exception):
    """Base exception for LLM calls."""


class LLMRateLimitError(LLMError):
    """429 – rate-limited by upstream provider."""


class LLMTokenLimitError(LLMError):
    """Response was truncated because of token limit."""


class LLMTimeoutError(LLMError):
    """Request timed out."""


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _headers() -> dict[str, str]:
    return {
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }


def _build_payload(
    system_prompt: str,
    user_prompt: str,
    model: str | None,
    max_tokens: int,
    temperature: float,
    stream: bool = False,
) -> dict:
    return {
        "model": model or MODEL_HEAVY,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": max_tokens,
        "temperature": temperature,
        "stream": stream,
    }


# ---------------------------------------------------------------------------
# Synchronous (non-streaming) call
# ---------------------------------------------------------------------------

async def call_llm(
    system_prompt: str,
    user_prompt: str,
    model: str | None = None,
    max_tokens: int = 8000,
    temperature: float = 0.3,
) -> str:
    """Call the LLM and return the full response text.

    Retries on 429 (exponential back-off) and timeouts up to
    ``LLM_MAX_RETRIES`` times.
    """
    payload = _build_payload(system_prompt, user_prompt, model, max_tokens, temperature)
    last_exc: Exception | None = None

    for attempt in range(1, LLM_MAX_RETRIES + 2):  # attempt 1 .. retries+1
        try:
            async with httpx.AsyncClient(timeout=LLM_TIMEOUT) as client:
                resp = await client.post(
                    f"{OPENAI_BASE_URL}/chat/completions",
                    headers=_headers(),
                    json=payload,
                )

            if resp.status_code == 429:
                wait = min(2 ** attempt, 30)
                logger.warning("LLM 429 rate-limit, retry in %ss (attempt %s)", wait, attempt)
                last_exc = LLMRateLimitError(f"429 on attempt {attempt}")
                await asyncio.sleep(wait)
                continue

            resp.raise_for_status()
            data = resp.json()

            choice = data["choices"][0]
            if choice.get("finish_reason") == "length":
                raise LLMTokenLimitError("Response truncated due to max_tokens")

            return choice["message"]["content"]

        except httpx.TimeoutException as exc:
            wait = min(2 ** attempt, 30)
            logger.warning("LLM timeout, retry in %ss (attempt %s)", wait, attempt)
            last_exc = LLMTimeoutError(str(exc))
            await asyncio.sleep(wait)
            continue

        except (LLMRateLimitError, LLMTimeoutError):
            raise

        except LLMTokenLimitError:
            raise

        except Exception as exc:
            last_exc = LLMError(str(exc))
            break

    raise last_exc or LLMError("LLM call failed after retries")


# ---------------------------------------------------------------------------
# Streaming call
# ---------------------------------------------------------------------------

async def call_llm_stream(
    system_prompt: str,
    user_prompt: str,
    model: str | None = None,
    max_tokens: int = 4000,
    temperature: float = 0.3,
) -> AsyncGenerator[str, None]:
    """Stream LLM response tokens as an async generator.

    Retries once on 429 / timeout before raising.
    """
    payload = _build_payload(
        system_prompt, user_prompt, model, max_tokens, temperature, stream=True
    )

    for attempt in range(1, LLM_MAX_RETRIES + 2):
        try:
            async with httpx.AsyncClient(timeout=LLM_TIMEOUT) as client:
                async with client.stream(
                    "POST",
                    f"{OPENAI_BASE_URL}/chat/completions",
                    headers=_headers(),
                    json=payload,
                ) as resp:
                    if resp.status_code == 429:
                        wait = min(2 ** attempt, 30)
                        logger.warning("LLM stream 429, retry in %ss", wait)
                        await asyncio.sleep(wait)
                        continue

                    resp.raise_for_status()

                    async for line in resp.aiter_lines():
                        if not line.startswith("data: "):
                            continue
                        data_str = line[len("data: "):]
                        if data_str.strip() == "[DONE]":
                            return

                        import json
                        try:
                            chunk = json.loads(data_str)
                        except json.JSONDecodeError:
                            continue

                        delta = chunk.get("choices", [{}])[0].get("delta", {})
                        content = delta.get("content")
                        if content:
                            yield content
                    return  # stream finished normally

        except httpx.TimeoutException:
            if attempt <= LLM_MAX_RETRIES:
                wait = min(2 ** attempt, 30)
                logger.warning("LLM stream timeout, retry in %ss", wait)
                await asyncio.sleep(wait)
                continue
            raise LLMTimeoutError("Stream timed out after retries")

    raise LLMRateLimitError("Stream rate-limited after retries")
