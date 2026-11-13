"""Main Flask application with proper type hints and structure."""

import logging
import time
import uuid
from datetime import datetime
from functools import wraps
from typing import Callable, Tuple

from flask import Flask, Response, g, jsonify, render_template, request

from src.api.middleware.rate_limit import RateLimiter, setup_rate_limiting
from src.api.routes.search import search_bp
from src.services.cache_service import cache_service
from src.services.performance_service import performance_service
from src.utils.config import AppConfig


def create_app(config: AppConfig) -> Flask:
    """Create and configure Flask application."""
    app = Flask(__name__, template_folder="../templates", static_folder="../static")

    # Configure Flask app
    app.config["SECRET_KEY"] = config.get_secret_value("secret_key")
    app.config["DEBUG"] = config.debug
    app.config["MAX_CONTENT_LENGTH"] = config.max_content_length

    # Configure logging with correlation IDs
    logging.basicConfig(
        level=getattr(logging, config.log_level),
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    )

    # Add security middleware
    register_security_middleware(app, config)

    # Add rate limiting
    rate_limiter = RateLimiter(
        max_requests=config.rate_limit_per_minute,
        window_seconds=60
    )
    setup_rate_limiting(app, rate_limiter)

    # Register blueprints
    app.register_blueprint(search_bp, url_prefix="/api")

    # Register routes
    register_routes(app)

    # Register error handlers
    register_error_handlers(app)

    return app


def register_security_middleware(app: Flask, config: AppConfig) -> None:
    """Register security middleware."""

    @app.before_request
    def add_correlation_id() -> None:
        """Add correlation ID for request tracking."""
        g.correlation_id = str(uuid.uuid4())
        g.start_time = time.time()

        # Start performance tracking
        performance_service.start_request(
            request_id=g.correlation_id,
            method=request.method,
            path=request.path
        )

    @app.before_request
    def log_request() -> None:
        """Log incoming requests."""
        app.logger.info(
            f"Request: {request.method} {request.path}",
            extra={"correlation_id": g.correlation_id}
        )

    @app.after_request
    def add_security_headers(response: Response) -> Response:
        """Add security headers to all responses."""
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' maps.googleapis.com unpkg.com cdnjs.cloudflare.com; "
            "style-src 'self' 'unsafe-inline' fonts.googleapis.com unpkg.com cdnjs.cloudflare.com; "
            "font-src 'self' fonts.gstatic.com cdnjs.cloudflare.com; "
            "img-src 'self' data: maps.gstatic.com maps.googleapis.com *.tile.openstreetmap.org; "
            "connect-src 'self'"
        )
        return response

    @app.after_request
    def log_response(response: Response) -> Response:
        """Log response status and complete performance tracking."""
        correlation_id = getattr(g, "correlation_id", "unknown")

        # Complete performance tracking
        response_size = None
        try:
            # Safely get response size for non-streaming responses
            if hasattr(response, 'get_data') and not response.direct_passthrough:
                data = response.get_data()
                response_size = len(data) if data else None
        except (RuntimeError, AttributeError):
            # Handle streaming/passthrough responses gracefully
            response_size = None

        performance_service.end_request(
            request_id=correlation_id,
            status_code=response.status_code,
            response_size=response_size
        )

        # Log response
        duration = time.time() - getattr(g, "start_time", time.time())
        app.logger.info(
            f"Response: {response.status_code} ({duration:.3f}s)",
            extra={"correlation_id": correlation_id}
        )
        return response


def register_routes(app: Flask) -> None:
    """Register main application routes."""

    @app.route("/")
    def index() -> str:
        """Main search page."""
        try:
            return render_template("index.html")
        except Exception as e:
            app.logger.error(f"Error rendering index.html: {e}")
            return jsonify({"error": f"Template error: {str(e)}"}), 500

    @app.route("/rentals")
    def rentals() -> str:
        """Rental search page."""
        try:
            return render_template("rentals.html")
        except Exception as e:
            app.logger.error(f"Error rendering rentals.html: {e}")
            return jsonify({"error": f"Template error: {str(e)}"}), 500

    @app.route("/health")
    def health() -> Response:
        """Health check endpoint."""
        return jsonify({"status": "healthy", "timestamp": datetime.now().isoformat()})

    @app.route("/metrics")
    def metrics() -> Response:
        """Performance metrics endpoint."""
        return jsonify({
            "performance": performance_service.get_all_stats(),
            "cache": cache_service.get_all_stats(),
            "timestamp": datetime.now().isoformat()
        })

    @app.route("/admin/cache/clear", methods=["POST"])
    def clear_cache() -> Response:
        """Clear all caches."""
        cache_service.clear_all()
        return jsonify({"status": "success", "message": "All caches cleared"})

    @app.route("/admin/cache/cleanup", methods=["POST"])
    def cleanup_cache() -> Response:
        """Cleanup expired cache entries."""
        cleanup_stats = cache_service.cleanup_all_expired()
        return jsonify({
            "status": "success",
            "message": "Expired entries cleaned up",
            "cleanup_stats": cleanup_stats
        })

    @app.route("/test/zillow")
    def test_zillow() -> Tuple[Response, int]:
        """Test if we can reach Zillow at all."""
        try:
            import requests

            response = requests.get("https://www.zillow.com/", timeout=10)
            return (
                jsonify({
                    "status_code": response.status_code,
                    "content_length": len(response.content),
                    "headers": dict(response.headers),
                    "success": response.status_code == 200,
                }),
                200,
            )
        except Exception as e:
            return jsonify({"error": str(e), "success": False}), 500


def register_error_handlers(app: Flask) -> None:
    """Register error handlers."""

    @app.errorhandler(404)
    def not_found(error) -> Tuple[Response, int]:
        """Handle 404 errors."""
        return jsonify({"error": "Not found"}), 404

    @app.errorhandler(500)
    def internal_error(error) -> Tuple[Response, int]:
        """Handle 500 errors."""
        return jsonify({"error": "Internal server error"}), 500


def main() -> None:
    """Main entry point."""
    try:
        config = AppConfig.from_environment()
        config.validate()
        app = create_app(config)
        app.run(debug=config.debug, host="0.0.0.0", port=config.port)
    except Exception as e:
        print(f"Failed to start application: {e}")
        exit(1)


if __name__ == "__main__":
    main()