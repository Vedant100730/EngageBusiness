"""Common AI provider interface and configuration errors."""
from typing import Protocol
import logging

from app.core.config import get_settings
from app.schemas.comment_analysis import CommentAnalysisResult

logger = logging.getLogger(__name__)


class AIConfigurationError(RuntimeError):
    pass


class AIProviderError(RuntimeError):
    pass


class CommentAnalysisProvider(Protocol):
    model: str

    @property
    def configured(self) -> bool: ...

    async def analyse_comment(
        self, comment_text: str, business_context: dict
    ) -> CommentAnalysisResult: ...


def _provider_for(name: str) -> CommentAnalysisProvider:
    if name == "gemini":
        from app.services.ai.gemini import GeminiCommentAnalysisProvider

        return GeminiCommentAnalysisProvider()
    if name == "groq":
        from app.services.ai.groq import GroqCommentAnalysisProvider

        return GroqCommentAnalysisProvider()
    raise AIConfigurationError(f"AI provider '{name}' is not supported for comment analysis.")


def get_comment_analysis_providers() -> list[CommentAnalysisProvider]:
    settings = get_settings()
    names = [settings.ai_provider.lower(), settings.ai_fallback_provider.lower()]
    providers: list[CommentAnalysisProvider] = []
    configuration_errors = []
    for name in dict.fromkeys(names):
        try:
            provider = _provider_for(name)
        except AIConfigurationError as exc:
            configuration_errors.append(str(exc))
            continue
        if provider.configured:
            providers.append(provider)
    if not providers:
        if configuration_errors:
            raise AIConfigurationError(" ".join(configuration_errors))
        raise AIConfigurationError(
            "No AI provider is configured. Set GEMINI_API_KEY or GROQ_API_KEY in backend/.env."
        )
    return providers


async def analyse_with_fallback(
    comment_text: str, business_context: dict
) -> tuple[CommentAnalysisResult, str]:
    providers = get_comment_analysis_providers()
    failures = []
    for index, provider in enumerate(providers):
        name = provider.__class__.__name__.replace("CommentAnalysisProvider", "").lower()
        try:
            result = await provider.analyse_comment(comment_text, business_context)
            return result, f"{name}/{provider.model}"
        except (AIProviderError, AIConfigurationError) as exc:
            failures.append(f"{name}: {exc}")
            if index < len(providers) - 1:
                logger.warning("AI provider %s failed; trying configured fallback", name)
    raise AIProviderError("All configured AI providers failed. " + " ".join(failures))


def get_comment_analysis_status() -> dict:
    settings = get_settings()
    try:
        providers = get_comment_analysis_providers()
    except AIConfigurationError:
        providers = []
    provider_name = settings.ai_provider.lower()
    provider_models = {
        provider.__class__.__name__.replace("CommentAnalysisProvider", "").lower(): provider.model
        for provider in providers
    }
    return {
        "configured": bool(providers),
        "provider": provider_name,
        "model": settings.ai_model,
        "fallback_provider": settings.ai_fallback_provider.lower(),
        "available_providers": provider_models,
    }
