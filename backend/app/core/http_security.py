"""Small pure helpers for HTTP request security policy."""


def is_json_content_type(content_type: str | None) -> bool:
    if not content_type:
        return False
    media_type = content_type.partition(";")[0].strip().lower()
    return media_type == "application/json" or (
        media_type.startswith("application/") and media_type.endswith("+json")
    )


def requires_json_content_type(method: str, path: str) -> bool:
    return method.upper() in {"POST", "PUT", "PATCH"} and path.startswith("/api/v1/")
