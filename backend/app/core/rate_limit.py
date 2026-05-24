from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.config import settings

try:
    from slowapi import Limiter
    from slowapi.errors import RateLimitExceeded
    from slowapi.middleware import SlowAPIMiddleware
    from slowapi.util import get_remote_address

    _AVAILABLE = True
except ImportError:  # pragma: no cover - optional dependency
    _AVAILABLE = False
    Limiter = None  # type: ignore[assignment]
    RateLimitExceeded = Exception  # type: ignore[assignment, misc]
    SlowAPIMiddleware = None  # type: ignore[assignment]

    def get_remote_address(request: Request) -> str:  # type: ignore[no-redef]
        client = request.client
        return client.host if client else "anonymous"


_ENABLED = _AVAILABLE and settings.app_env.lower() not in {"test", "testing"}

limiter = Limiter(key_func=get_remote_address) if _ENABLED else None


def register_rate_limiting(app: FastAPI) -> None:
    if not _ENABLED or limiter is None:
        return

    app.state.limiter = limiter
    app.add_middleware(SlowAPIMiddleware)

    @app.exception_handler(RateLimitExceeded)
    async def rate_limit_handler(_: Request, exc: RateLimitExceeded) -> JSONResponse:
        return JSONResponse(
            status_code=429,
            content={"detail": f"Rate limit exceeded: {exc.detail}", "code": "too_many_requests"},
        )
