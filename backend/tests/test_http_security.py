import pytest

from app.core.http_security import is_json_content_type, requires_json_content_type


@pytest.mark.parametrize("content_type", [
    "application/json",
    "Application/JSON; charset=utf-8",
    "application/problem+json",
])
def test_json_media_types_are_accepted(content_type):
    assert is_json_content_type(content_type)


@pytest.mark.parametrize("content_type", [None, "text/plain", "application/x-www-form-urlencoded", "image/png"])
def test_non_json_media_types_are_rejected(content_type):
    assert not is_json_content_type(content_type)


def test_json_content_type_policy_only_applies_to_api_mutations():
    assert requires_json_content_type("POST", "/api/v1/comments/sync")
    assert requires_json_content_type("PUT", "/api/v1/comments/comment-id")
    assert not requires_json_content_type("GET", "/api/v1/comments")
    assert not requires_json_content_type("POST", "/health")


def test_rate_limit_uses_valid_single_value_cloudflare_ip_and_ignores_x_forwarded_for():
    from starlette.requests import Request
    from app.core.rate_limit import client_address

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "https",
        "path": "/",
        "raw_path": b"/",
        "query_string": b"",
        "headers": [
            (b"cf-connecting-ip", b"203.0.113.10"),
            (b"x-forwarded-for", b"198.51.100.77"),
        ],
        "client": ("127.0.0.1", 1234),
        "server": ("testserver", 443),
    }
    assert client_address(Request(scope)) == "203.0.113.10"


def test_rate_limit_falls_back_to_direct_peer_for_invalid_cloudflare_ip():
    from starlette.requests import Request
    from app.core.rate_limit import client_address

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/",
        "raw_path": b"/",
        "query_string": b"",
        "headers": [(b"cf-connecting-ip", b"not-an-ip")],
        "client": ("192.0.2.4", 1234),
        "server": ("testserver", 80),
    }
    assert client_address(Request(scope)) == "192.0.2.4"


def test_api_rejects_non_json_request_body():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/auth/verify",
            content="{}",
            headers={"Content-Type": "text/plain"},
        )
    assert response.status_code == 415
    assert response.json()["detail"] == "Content-Type must be application/json."


def test_auth_verify_endpoint_enforces_rate_limit():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as client:
        responses = [client.post("/api/v1/auth/verify", json={}) for _ in range(31)]
    assert all(response.status_code == 401 for response in responses[:30])
    assert responses[-1].status_code == 429
