"""Rate limiting middleware."""

import time
from collections import defaultdict, deque
from functools import wraps
from typing import Callable, Dict, List

from flask import Flask, Request, Response, g, jsonify, request


class RateLimiter:
    """Simple in-memory rate limiter."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests: Dict[str, deque] = defaultdict(deque)

    def is_allowed(self, identifier: str) -> bool:
        """Check if request is allowed for given identifier."""
        now = time.time()
        window_start = now - self.window_seconds

        # Clean old requests
        while self.requests[identifier] and self.requests[identifier][0] < window_start:
            self.requests[identifier].popleft()

        # Check if under limit
        if len(self.requests[identifier]) < self.max_requests:
            self.requests[identifier].append(now)
            return True

        return False

    def time_until_reset(self, identifier: str) -> int:
        """Get seconds until rate limit resets."""
        if not self.requests[identifier]:
            return 0

        oldest_request = self.requests[identifier][0]
        return max(0, int(self.window_seconds - (time.time() - oldest_request)))


def setup_rate_limiting(app: Flask, rate_limiter: RateLimiter) -> None:
    """Set up rate limiting middleware."""

    def get_client_ip() -> str:
        """Get client IP address."""
        # Check for forwarded headers (for reverse proxies)
        if request.headers.get('X-Forwarded-For'):
            return request.headers.get('X-Forwarded-For').split(',')[0].strip()
        elif request.headers.get('X-Real-IP'):
            return request.headers.get('X-Real-IP')
        else:
            return request.remote_addr or 'unknown'

    @app.before_request
    def check_rate_limit() -> Response:
        """Check rate limit before processing request."""
        # Skip rate limiting for static files and health checks
        if request.endpoint in ['static', 'health']:
            return

        client_ip = get_client_ip()

        if not rate_limiter.is_allowed(client_ip):
            reset_time = rate_limiter.time_until_reset(client_ip)

            app.logger.warning(
                f"Rate limit exceeded for IP: {client_ip}",
                extra={"correlation_id": getattr(g, "correlation_id", "unknown")}
            )

            response = jsonify({
                "error": "Rate limit exceeded",
                "retry_after": reset_time,
                "limit": rate_limiter.max_requests,
                "window": rate_limiter.window_seconds
            })
            response.status_code = 429
            response.headers['Retry-After'] = str(reset_time)
            response.headers['X-RateLimit-Limit'] = str(rate_limiter.max_requests)
            response.headers['X-RateLimit-Window'] = str(rate_limiter.window_seconds)
            return response

    @app.after_request
    def add_rate_limit_headers(response: Response) -> Response:
        """Add rate limit headers to response."""
        if request.endpoint not in ['static', 'health']:
            client_ip = get_client_ip()
            remaining = rate_limiter.max_requests - len(rate_limiter.requests[client_ip])
            reset_time = rate_limiter.time_until_reset(client_ip)

            response.headers['X-RateLimit-Limit'] = str(rate_limiter.max_requests)
            response.headers['X-RateLimit-Remaining'] = str(max(0, remaining))
            response.headers['X-RateLimit-Reset'] = str(int(time.time()) + reset_time)

        return response


def rate_limit(max_requests: int = 60, window_seconds: int = 60) -> Callable:
    """Decorator for route-specific rate limiting."""
    def decorator(f: Callable) -> Callable:
        @wraps(f)
        def wrapper(*args, **kwargs):
            # This is a placeholder for route-specific rate limiting
            # The app-level rate limiting handles most cases
            return f(*args, **kwargs)
        return wrapper
    return decorator