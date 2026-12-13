"""Groq chat-completions provider for structured comment classification."""
import json
import logging

import httpx
from pydantic import ValidationError

from app.core.config import get_settings
from app.schemas.comment_analysis import CommentAnalysisResult
from app.services.ai.prompt import build_analysis_prompt
from app.services.ai.provider import AIConfigurationError, AIProviderError

logger = logging.getLogger(__name__)
_GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
_COMMENT_ANALYSIS_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "sentiment": {
            "type": "string",
            "enum": ["positive", "neutral", "negative", "mixed", "unknown"],
        },
        "sentiment_score": {"type": "number"},
        "intent": {
            "type": "string",
            "enum": [
                "appreciation",
                "complaint",
                "product_inquiry",
                "service_inquiry",
                "suggestion",
                "purchase_interest",
                "general_feedback",
                "other",
                "unknown",
            ],
        },
        "priority": {"type": "string", "enum": ["low", "medium", "high"]},
        "topics": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
        "language": {"type": "string"},
    },
    "required": [
        "sentiment",
        "sentiment_score",
        "intent",
        "priority",
        "topics",
        "summary",
        "language",
    ],
}


class GroqCommentAnalysisProvider:
    def __init__(self) -> None:
        self.settings = get_settings()
        self.model = self.settings.groq_model.strip()

    @property
    def configured(self) -> bool:
        return bool(self.settings.groq_api_key and self.model)

    async def analyse_comment(
        self, comment_text: str, business_context: dict
    ) -> CommentAnalysisResult:
        if not self.configured:
            raise AIConfigurationError(
                "Groq is not configured. Set GROQ_API_KEY in backend/.env and restart the backend."
            )

        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "system",
                    "content": "You classify customer comments. Return only a JSON object matching the requested fields.",
                },
                {"role": "user", "content": build_analysis_prompt(comment_text, business_context)},
            ],
            "temperature": min(max(self.settings.ai_temperature, 0), 1),
            "max_completion_tokens": self.settings.ai_max_tokens,
            "reasoning_effort": "low",
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": "comment_analysis",
                    "strict": True,
                    "schema": _COMMENT_ANALYSIS_SCHEMA,
                },
            },
        }
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(60, connect=10)) as client:
                response = await client.post(
                    _GROQ_CHAT_URL,
                    headers={
                        "Authorization": f"Bearer {self.settings.groq_api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
        except httpx.HTTPError as exc:
            logger.warning("Groq comment analysis transport failed: %s", type(exc).__name__)
            raise AIProviderError("Groq could not be reached. Check backend connectivity and retry.") from exc

        if response.is_error:
            logger.warning("Groq comment analysis returned HTTP %s", response.status_code)
            if response.status_code == 429:
                raise AIProviderError("Groq rate limit or project quota reached (HTTP 429).")
            if response.status_code in (401, 403):
                raise AIProviderError("Groq rejected the configured API key (HTTP 401/403).")
            raise AIProviderError(f"Groq analysis failed (HTTP {response.status_code}).")

        try:
            body = response.json()
            output = body["choices"][0]["message"]["content"]
            if not isinstance(output, str) or not output.strip():
                raise ValueError("Empty Groq response")
            return CommentAnalysisResult.model_validate(json.loads(output))
        except (ValueError, KeyError, IndexError, TypeError, ValidationError) as exc:
            logger.warning("Groq returned an invalid comment-analysis response")
            raise AIProviderError("Groq returned invalid analysis JSON. Retry this comment.") from exc
