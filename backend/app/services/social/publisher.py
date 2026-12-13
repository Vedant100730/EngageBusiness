"""Publish an approved reply using the linked platform account token."""
import logging
from datetime import datetime, timezone, timedelta

import httpx

from app.services.oauth import google as google_oauth
from app.services.social_account import SocialAccountService

logger = logging.getLogger(__name__)
_GRAPH_BASE = "https://graph.facebook.com/v27.0"
_YOUTUBE_COMMENTS_URL = "https://www.googleapis.com/youtube/v3/comments"


class ReplyPublishError(RuntimeError):
    def __init__(self, message: str, *, uncertain: bool = False):
        super().__init__(message)
        self.uncertain = uncertain


async def _post_meta_reply(platform: str, comment_id: str, token: str, reply_text: str) -> str:
    edge = "comments" if platform == "facebook" else "replies"
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30, connect=10)) as client:
            response = await client.post(
                f"{_GRAPH_BASE}/{comment_id}/{edge}",
                headers={"Authorization": f"Bearer {token}"},
                data={"message": reply_text},
            )
        if response.is_error:
            logger.warning("Meta %s reply returned HTTP %s", platform, response.status_code)
            raise ReplyPublishError(
                f"{platform.title()} rejected the reply (HTTP {response.status_code}). Check permissions and comment eligibility.",
                uncertain=response.status_code >= 500,
            )
        reply_id = response.json().get("id")
        if not reply_id:
            raise ReplyPublishError(f"{platform.title()} did not return a reply ID.", uncertain=True)
        return str(reply_id)
    except ReplyPublishError:
        raise
    except (httpx.HTTPError, ValueError, TypeError) as exc:
        logger.warning("Meta %s reply transport or response failed (%s)", platform, type(exc).__name__)
        raise ReplyPublishError(
            f"Could not confirm whether the {platform.title()} reply was published. Check the platform before retrying.",
            uncertain=True,
        ) from exc


async def _publish_youtube(comment_id: str, tokens: dict, account: dict, owner_id: str, reply_text: str) -> str:
    access_token = tokens.get("access_token")
    expires_at = account.get("token_expires_at")
    try:
        expiry = datetime.fromisoformat(expires_at.replace("Z", "+00:00")) if expires_at else None
    except (TypeError, ValueError):
        expiry = None
    if not access_token or (expiry and expiry <= datetime.now(timezone.utc) + timedelta(minutes=2)):
        refresh_token = tokens.get("refresh_token")
        if not refresh_token:
            raise ReplyPublishError("The YouTube access token has expired. Reconnect the YouTube account and try again.")
        try:
            refreshed = google_oauth.refresh_access_token(refresh_token)
            access_token = refreshed.get("access_token")
            if not access_token:
                raise ValueError("No refreshed token")
            expires_at = google_oauth.calculate_token_expiry(refreshed.get("expires_in"))
            SocialAccountService.update_token(
                account["id"], owner_id, access_token,
                refresh_token=refreshed.get("refresh_token"), expires_at=expires_at,
            )
        except Exception as exc:
            logger.warning("Could not refresh YouTube token (%s)", type(exc).__name__)
            raise ReplyPublishError("Could not refresh YouTube access. Reconnect the account and retry.") from exc

    payload = {
        "snippet": {"parentId": comment_id, "textOriginal": reply_text},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30, connect=10)) as client:
            response = await client.post(
                _YOUTUBE_COMMENTS_URL,
                params={"part": "snippet"},
                headers={"Authorization": f"Bearer {access_token}"},
                json=payload,
            )
        if response.is_error:
            logger.warning("YouTube reply returned HTTP %s", response.status_code)
            raise ReplyPublishError(
                f"YouTube rejected the reply (HTTP {response.status_code}). Check youtube.force-ssl permission and comment eligibility.",
                uncertain=response.status_code >= 500,
            )
        reply_id = response.json().get("id")
        if not reply_id:
            raise ReplyPublishError("YouTube did not return a reply ID.", uncertain=True)
        return str(reply_id)
    except ReplyPublishError:
        raise
    except (httpx.HTTPError, ValueError, TypeError) as exc:
        logger.warning("YouTube reply transport or response failed (%s)", type(exc).__name__)
        raise ReplyPublishError(
            "Could not confirm whether the YouTube reply was published. Check the platform before retrying.",
            uncertain=True,
        ) from exc


async def publish_reply(comment: dict, reply_text: str, owner_id: str) -> str:
    platform = comment.get("platform")
    account_id = comment.get("social_account_id")
    try:
        account = SocialAccountService.get_by_id(account_id, owner_id) if account_id else None
    except Exception as exc:
        logger.error("Could not load the connected account for reply publishing (%s)", type(exc).__name__)
        raise ReplyPublishError("Could not load the connected social account. Refresh or reconnect it, then try again.") from exc
    if not account or account.get("status") != "active":
        raise ReplyPublishError("The connected social account is unavailable. Reconnect it before publishing.")
    if account.get("business_id") != comment.get("business_id") or account.get("platform") != platform:
        raise ReplyPublishError("The comment's linked social account does not match its platform or business.")
    try:
        tokens = SocialAccountService.get_tokens(account_id, owner_id)
    except Exception as exc:
        logger.error("Could not read connected account credentials for reply publishing (%s)", type(exc).__name__)
        raise ReplyPublishError("Could not read the connected account credentials. Reconnect the account, then try again.") from exc
    if platform in ("facebook", "instagram"):
        if not tokens.get("access_token"):
            raise ReplyPublishError(f"The {platform.title()} access token is missing. Reconnect the account before publishing.")
        return await _post_meta_reply(platform, comment["platform_comment_id"], tokens["access_token"], reply_text)
    if platform == "youtube":
        return await _publish_youtube(comment["platform_comment_id"], tokens, account, owner_id, reply_text)
    raise ReplyPublishError("Replies are not supported for this platform.")
