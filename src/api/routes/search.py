"""Search API routes."""

import traceback
from datetime import datetime
from typing import Any, Dict, Tuple

from flask import Blueprint, Response, current_app, jsonify, request

from src.models.property import SearchRequest, SearchResponse, SearchFilters, SearchArea, SemanticConfig
from src.services.search_service import SearchService

search_bp = Blueprint("search", __name__)
search_service = SearchService()


@search_bp.route("/properties", methods=["POST"])
def search_properties() -> Tuple[Response, int]:
    """API endpoint for semantic house search."""
    try:
        # Get search parameters from request
        data: Dict[str, Any] = request.get_json() or {}

        # Create search request
        search_request = SearchRequest.from_api_request(data)

        # Perform search
        search_response = search_service.search_properties(search_request)

        if search_response.success:
            response_data = {
                "success": True,
                "query": search_response.query,
                "interpreted_filters": search_response.interpreted_filters,
                "properties": [prop.__dict__ for prop in search_response.properties[:50]],
                "summary": search_response.summary.__dict__ if search_response.summary else None,
                "search_date": datetime.now().isoformat(),
            }
            return jsonify(response_data), 200
        else:
            return (
                jsonify({
                    "success": False,
                    "error": search_response.error or "No properties found matching criteria",
                    "query": search_response.query,
                }),
                404,
            )

    except ValueError as e:
        current_app.logger.warning(f"Invalid search request: {str(e)}")
        return jsonify({"success": False, "error": f"Invalid request: {str(e)}"}), 400
    except Exception as e:
        current_app.logger.error(f"Search error: {str(e)}")
        current_app.logger.error(traceback.format_exc())
        return (
            jsonify({
                "success": False,
                "error": f"Search failed: {str(e)}",
                "query": data.get("query", "") if "data" in locals() else "",
            }),
            500,
        )


@search_bp.route("/search", methods=["POST"])
def search() -> Tuple[Response, int]:
    """Unified search endpoint (redirects to property search for backwards compatibility)."""
    return search_properties()


@search_bp.route("/rentals", methods=["POST"])
def search_rentals() -> Tuple[Response, int]:
    """API endpoint for rental search."""
    try:
        # Get search parameters from request
        data: Dict[str, Any] = request.get_json() or {}
        
        # Mark this as a rental search
        data['search_type'] = 'rent'

        # Create search request
        search_request = SearchRequest.from_api_request(data)

        # Perform search
        search_response = search_service.search_properties(search_request)

        if search_response.success:
            response_data = {
                "success": True,
                "query": search_response.query,
                "interpreted_filters": search_response.interpreted_filters,
                "properties": [prop.__dict__ for prop in search_response.properties[:50]],
                "summary": search_response.summary.__dict__ if search_response.summary else None,
                "search_date": datetime.now().isoformat(),
                "search_type": "rent",
            }
            return jsonify(response_data), 200
        else:
            return (
                jsonify({
                    "success": False,
                    "error": search_response.error or "No rentals found matching criteria",
                    "query": search_response.query,
                }),
                404,
            )

    except ValueError as e:
        current_app.logger.warning(f"Invalid rental search request: {str(e)}")
        return jsonify({"success": False, "error": f"Invalid request: {str(e)}"}), 400
    except Exception as e:
        current_app.logger.error(f"Rental search error: {str(e)}")
        current_app.logger.error(traceback.format_exc())
        return (
            jsonify({
                "success": False,
                "error": f"Rental search failed: {str(e)}",
                "query": data.get("query", "") if "data" in locals() else "",
            }),
            500,
        )


@search_bp.route("/neighborhoods", methods=["GET"])
def get_neighborhoods() -> Response:
    """API endpoint to get supported neighborhoods."""
    neighborhoods = [
        "Mission District",
        "SOMA",
        "Financial District",
        "Castro",
        "Noe Valley",
        "Bernal Heights",
        "Potrero Hill",
        "Hayes Valley",
        "Marina",
        "Russian Hill",
        "North Beach",
        "Pacific Heights",
        "Sunset",
        "Richmond",
        "Cole Valley",
        "Alamo Square",
        "NOPA",
        "Haight",
        "Tenderloin",
        "Downtown",
    ]
    return jsonify(neighborhoods)


@search_bp.route("/debug", methods=["POST"])
def debug_search() -> Tuple[Response, int]:
    """Debug endpoint to test search without full processing."""
    try:
        data: Dict[str, Any] = request.get_json() or {}
        query = data.get("query", "")

        # Test basic search functionality
        test_request = SearchRequest.from_api_request({
            "query": query,
            "center": "San Francisco, CA",
            "radius": 2.0,
            "min_price": 1000000,
            "max_price": 2000000,
            "min_sqft": 1000,
            "max_sqft": 2000,
            "max_listings": 10,
        })

        # Test search service
        is_available = search_service.is_available()
        config_dict = {
            "search_area": test_request.search_area.__dict__,
            "filters": test_request.filters.__dict__,
            "semantic": test_request.semantic.__dict__,
            "max_listings": test_request.max_listings,
        }

        return jsonify({
            "success": is_available,
            "query": query,
            "config": config_dict,
            "service_available": is_available,
        }), 200

    except Exception as e:
        return jsonify({"error": str(e), "traceback": traceback.format_exc()}), 500