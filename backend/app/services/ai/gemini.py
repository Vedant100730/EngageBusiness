"""Gemini REST provider for structured comment classification."""
import asyncio
import json
import logging
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import quote

import httpx
from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.comment_analysis import CommentAnalysisResult
from app.services.ai.provider import AIConfigurationError, AIProviderError
from app.services.ai.prompt import build_analysis_prompt

logger = logging.getLogger(__name__)
_GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models"


class GeminiCommentAnalysisProvider:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.model = self.settings.ai_model.strip()

    @property
    def configured(self) -> bool:
        return bool(self.settings.gemini_api_key and self.model)

    async def analyse_comment(
        self, comment_text: str, business_context: dict
    ) -> CommentAnalysisResult:
        if not self.configured:
            raise AIConfigurationError(
                "Gemini is not configured. Set GEMINI_API_KEY in backend/.env and restart the backend."
            )

        prompt = build_analysis_prompt(comment_text, business_context)
        payload = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": min(max(self.settings.ai_temperature, 0), 1),
                "maxOutputTokens": self.settings.ai_max_tokens,
                "thinkingConfig": {"thinkingLevel": "LOW"},
                "responseMimeType": "application/json",
                "responseJsonSchema": CommentAnalysisResult.model_json_schema(),
            },
        }
        url = f"{_GEMINI_BASE}/{quote(self.model, safe='-._')}:generateContent"
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(30, connect=10)) as client:
                for attempt in range(2):
                    try:
                        response = await client.post(
                            url,
                            headers={
                                "x-goog-api-key": self.settings.gemini_api_key,
                                "Content-Type": "application/json",
                            },
                            json=payload,
                        )
                    except (httpx.ConnectError, httpx.ConnectTimeout) as exc:
                        if attempt == 0:
                            await asyncio.sleep(1)
                            continue
                        logger.warning("Gemini connection failed: %s", type(exc).__name__)
                        raise AIProviderError(
                            "Backend could not connect to Gemini. Check internet access, firewall, or proxy settings."
                        ) from exc
                    except httpx.ReadTimeout as exc:
                        logger.warning("Gemini response timed out after 30 seconds; fallback may be used")
                        raise AIProviderError(
                            "Gemini did not respond within 30 seconds; trying the configured fallback provider."
                        ) from exc
                    if response.status_code == 503 and attempt == 0:
                        retry_after = response.headers.get("Retry-After")
                        try:
                            delay = float(retry_after) if retry_after is not None else 2.0
                        except ValueError:
                            try:
                                retry_at = parsedate_to_datetime(retry_after)
                                delay = max(0, (retry_at - datetime.now(timezone.utc)).total_seconds())
                            except (TypeError, ValueError, OverflowError):
                                delay = 2.0
                        if delay <= 10:
                            await asyncio.sleep(max(0, delay))
                            continue
                        raise AIProviderError(
                            f"Gemini is temporarily overloaded (HTTP 503). Retry after {int(delay)} seconds."
                        )
                    break
        except httpx.HTTPError as exc:
            logger.warning("Gemini HTTP transport failed: %s", type(exc).__name__)
            raise AIProviderError(
                "Gemini request failed at the network layer. Check backend connectivity and retry."
            ) from exc

        if response.is_error:
            logger.warning("Gemini comment analysis returned HTTP %s", response.status_code)
            if response.status_code == 429:
                raise AIProviderError(
                    "Gemini rate limit or project quota reached (HTTP 429). Check AI Studio usage and limits before retrying."
                )
            if response.status_code == 503:
                raise AIProviderError(
                    "Gemini is temporarily overloaded (HTTP 503). Wait briefly, then retry."
                )
            if response.status_code >= 500:
                raise AIProviderError(
                    f"Gemini service returned HTTP {response.status_code}. Retry later."
                )
            raise AIProviderError(
                f"Gemini analysis failed (HTTP {response.status_code}). Check the API key, model, and quota."
            )

        try:
            body = response.json()
            parts = body["candidates"][0]["content"]["parts"]
            output = "".join(part.get("text", "") for part in parts)
            return CommentAnalysisResult.model_validate(json.loads(output))
        except (ValueError, KeyError, IndexError, TypeError, ValidationError) as exc:
            logger.warning("Gemini returned an invalid comment-analysis response")
            raise AIProviderError("Gemini returned an invalid analysis. Retry this comment.") from exc
