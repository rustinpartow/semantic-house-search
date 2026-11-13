"""Unit tests for the main application."""

import os
import sys
from unittest.mock import MagicMock, patch

import pytest

# Add src to path for testing
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'src'))

from src.app import create_app
from src.utils.config import AppConfig


@pytest.fixture
def test_config():
    """Create test configuration."""
    return AppConfig(
        secret_key="test-secret-key",
        flask_env="testing",
        debug=True,
        port=5001,
    )


@pytest.fixture
def app(test_config):
    """Create test app instance."""
    return create_app(test_config)


@pytest.fixture
def client(app):
    """Create test client."""
    app.config["TESTING"] = True
    return app.test_client()


def test_health_endpoint(client):
    """Test health check endpoint."""
    response = client.get("/health")
    assert response.status_code == 200

    data = response.get_json()
    assert data["status"] == "healthy"
    assert "timestamp" in data


def test_index_route(client):
    """Test main index route."""
    with patch("src.app.render_template", return_value="<html>Test</html>"):
        response = client.get("/")
        assert response.status_code == 200


def test_neighborhoods_endpoint(client):
    """Test neighborhoods API endpoint."""
    response = client.get("/api/neighborhoods")
    assert response.status_code == 200

    neighborhoods = response.get_json()
    assert isinstance(neighborhoods, list)
    assert len(neighborhoods) > 0
    assert "Mission District" in neighborhoods


def test_search_endpoint_with_valid_data(client):
    """Test search endpoint with valid data."""
    search_data = {
        "query": "modern apartment",
        "min_price": 1000000,
        "max_price": 2000000,
        "min_sqft": 1000,
        "max_sqft": 2000,
        "center": "San Francisco, CA",
        "radius": 2.0,
    }

    response = client.post("/api/properties", json=search_data)
    # Should return 200, 404, or 500 depending on service availability
    assert response.status_code in [200, 404, 500]

    data = response.get_json()
    assert "success" in data
    assert "query" in data


def test_search_endpoint_with_empty_data(client):
    """Test search endpoint with empty data."""
    response = client.post("/api/properties", json={})
    # Should handle gracefully
    assert response.status_code in [200, 400, 404, 500]

    data = response.get_json()
    assert "success" in data


def test_debug_endpoint(client):
    """Test debug search endpoint."""
    response = client.post("/api/debug", json={"query": "test"})
    assert response.status_code == 200

    data = response.get_json()
    assert "query" in data
    assert "service_available" in data
    assert data["query"] == "test"


def test_zillow_test_endpoint(client):
    """Test Zillow connectivity test."""
    with patch("requests.get") as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.content = b"test content"
        mock_response.headers = {"Content-Type": "text/html"}
        mock_get.return_value = mock_response

        response = client.get("/test/zillow")
        assert response.status_code == 200

        data = response.get_json()
        assert data["success"] is True
        assert data["status_code"] == 200


def test_404_error_handler(client):
    """Test 404 error handling."""
    response = client.get("/non-existent-route")
    assert response.status_code == 404

    data = response.get_json()
    assert data["error"] == "Not found"


def test_config_validation():
    """Test configuration validation."""
    # Test valid config
    config = AppConfig(secret_key="valid-key", flask_env="development")
    config.validate()  # Should not raise

    # Test invalid config
    with pytest.raises(ValueError, match="SECRET_KEY is required"):
        invalid_config = AppConfig(secret_key="", flask_env="development")
        invalid_config.validate()

    # Test production config with dev key
    with pytest.raises(ValueError, match="SECRET_KEY must be set in production"):
        prod_config = AppConfig(
            secret_key="dev-secret-key-change-in-production",
            flask_env="production"
        )
        prod_config.validate()


def test_app_creation(test_config):
    """Test app creation with valid config."""
    app = create_app(test_config)
    assert app is not None
    assert app.config["SECRET_KEY"] == test_config.secret_key
    assert app.config["DEBUG"] == test_config.debug