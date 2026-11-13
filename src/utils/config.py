"""Configuration management with validation."""

import os
from dataclasses import dataclass
from typing import Optional


@dataclass
class AppConfig:
    """Application configuration with validation."""

    secret_key: str
    flask_env: str = "production"
    log_level: str = "INFO"
    port: int = 5000
    debug: bool = False

    # External APIs
    openai_api_key: Optional[str] = None
    zillow_api_key: Optional[str] = None

    # Security settings
    max_content_length: int = 16 * 1024 * 1024  # 16MB
    session_timeout: int = 3600  # 1 hour
    rate_limit_per_minute: int = 60

    @classmethod
    def from_environment(cls) -> "AppConfig":
        """Create configuration from environment variables."""
        return cls(
            secret_key=os.environ.get("SECRET_KEY", "dev-secret-key-change-in-production"),
            flask_env=os.environ.get("FLASK_ENV", "production"),
            log_level=os.environ.get("LOG_LEVEL", "INFO"),
            port=int(os.environ.get("PORT", 5000)),
            debug=os.environ.get("FLASK_ENV") == "development",
            openai_api_key=os.environ.get("OPENAI_API_KEY"),
            zillow_api_key=os.environ.get("ZILLOW_API_KEY"),
        )

    def validate(self) -> None:
        """Validate configuration."""
        if self.flask_env == "production" and self.secret_key == "dev-secret-key-change-in-production":
            raise ValueError("SECRET_KEY must be set in production environment")

        if not self.secret_key:
            raise ValueError("SECRET_KEY is required")

        if self.port <= 0 or self.port > 65535:
            raise ValueError("PORT must be between 1 and 65535")

    def get_secret_value(self, field_name: str) -> Optional[str]:
        """Get secret value (simplified for testing)."""
        return getattr(self, field_name, None)