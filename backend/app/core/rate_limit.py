"""Shared API rate limiter. Production requires Redis-backed storage."""
from ipaddress import ip_address

from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings

settings = get_settings()


def client_address(request) -> str:
    """Use Cloudflare's single-value visitor IP when supplied; ignore spoofable XFF."""
    forwarded_ip = request.headers.get("cf-connecting-ip", "").strip()
    if forwarded_ip:
        try:
            return str(ip_address(forwarded_ip))
        except ValueError:
            pass
    return get_remote_address(request)


limiter = Limiter(
    key_func=client_address,
    storage_uri=settings.rate_limit_storage_uri or "memory://",
    headers_enabled=True,
)
