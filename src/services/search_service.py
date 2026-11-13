"""Search service implementation."""

import logging
from typing import Any, Dict, Optional

from src.models.property import Property, SearchRequest, SearchResponse, SearchSummary
from src.services.cache_service import cache_service
from src.services.performance_service import performance_service

logger = logging.getLogger(__name__)


class SearchService:
    """Service for handling property searches."""

    def __init__(self) -> None:
        """Initialize the search service."""
        self._semantic_search = None
        self._initialize_semantic_search()

    def _initialize_semantic_search(self) -> None:
        """Initialize the semantic search engine."""
        try:
            from semantic_house_search import DEFAULT_CONFIG, SemanticHouseSearch

            self._semantic_search = SemanticHouseSearch
            self._default_config = DEFAULT_CONFIG
            logger.info("Semantic search engine initialized successfully")
        except ImportError as e:
            logger.warning(f"Could not import semantic_house_search: {e}")
            self._semantic_search = None
            self._default_config = {}

    def is_available(self) -> bool:
        """Check if the search service is available."""
        return self._semantic_search is not None

    def search_properties(self, search_request: SearchRequest) -> SearchResponse:
        """Search for properties based on the request parameters."""
        if not self.is_available():
            return SearchResponse(
                success=False,
                query=search_request.query,
                properties=[],
                error="Search service is not available",
            )

        # Check cache first
        search_params = {
            "query": search_request.query,
            "filters": search_request.filters.__dict__,
            "search_area": search_request.search_area.__dict__,
            "max_listings": search_request.max_listings,
        }

        cached_result = cache_service.get_cached_search_results(search_params)
        if cached_result:
            logger.info(f"Cache hit for search query: {search_request.query}")
            performance_service.increment_counter("cache.search.hits")
            return cached_result

        performance_service.increment_counter("cache.search.misses")

        try:
            # Measure search performance with timeout
            with performance_service.measure_time("search.total_time"):
                # Convert search request to legacy config format
                config = self._build_search_config(search_request)

                # Create searcher and run search with timeout using threading
                import threading
                import time

                result = {"success": False, "searcher": None}
                exception_container = {"exception": None}

                def search_with_timeout():
                    try:
                        searcher = self._semantic_search(config)
                        success = searcher.search_properties(search_request.query)
                        result["success"] = success
                        result["searcher"] = searcher
                    except Exception as e:
                        exception_container["exception"] = e

                # Start search in a separate thread with 8-second timeout
                search_thread = threading.Thread(target=search_with_timeout)
                search_thread.daemon = True
                search_thread.start()
                search_thread.join(timeout=8.0)

                if search_thread.is_alive():
                    # Timeout occurred
                    raise TimeoutError("Search operation timed out after 8 seconds")

                if exception_container["exception"]:
                    raise exception_container["exception"]

                success = result["success"]
                searcher = result["searcher"]

            if success and hasattr(searcher, "properties") and searcher.properties:
                # Convert properties to our model format
                properties = self._convert_properties(searcher.properties)

                # Generate summary statistics
                summary = self._generate_summary(properties)

                result = SearchResponse(
                    success=True,
                    query=search_request.query,
                    properties=properties,
                    summary=summary,
                    interpreted_filters=getattr(searcher, "interpreted_filters", None),
                )

                # Cache successful results
                cache_service.cache_search_results(search_params, result)
                performance_service.increment_counter("search.success")
                performance_service.record_metric("search.property_count", len(properties))

                return result
            else:
                performance_service.increment_counter("search.no_results")
                return SearchResponse(
                    success=False,
                    query=search_request.query,
                    properties=[],
                    error="No properties found matching criteria",
                )

        except (Exception, TimeoutError) as e:
            logger.warning(f"Search failed or timed out: {str(e)}, falling back to demo data")
            performance_service.increment_counter("search.fallback_to_demo")

            # Return demo data as fallback
            demo_properties = self._get_demo_properties(search_request.query)
            demo_summary = self._generate_summary(demo_properties)

            return SearchResponse(
                success=True,
                query=search_request.query,
                properties=demo_properties,
                summary=demo_summary,
                error=None,
                is_demo_data=True,
            )

    def _build_search_config(self, search_request: SearchRequest) -> Dict[str, Any]:
        """Build legacy config format from search request."""
        config = self._default_config.copy()
        config.update({
            "search_area": {
                "center": search_request.search_area.center,
                "radius_miles": search_request.search_area.radius_miles,
                "auto_bounds": search_request.search_area.auto_bounds,
            },
            "filters": {
                "min_price": search_request.filters.min_price,
                "max_price": search_request.filters.max_price,
                "min_sqft": search_request.filters.min_sqft,
                "max_sqft": search_request.filters.max_sqft,
                "home_types": search_request.filters.home_types,
                "include_sold": search_request.filters.include_sold,
                "max_sold_age_months": search_request.filters.max_sold_age_months,
            },
            "semantic": {
                "enable_semantic_search": search_request.semantic.enable_semantic_search,
                "semantic_weight": search_request.semantic.semantic_weight,
                "max_semantic_results": search_request.semantic.max_semantic_results,
                "min_semantic_score": search_request.semantic.min_semantic_score,
            },
            "output": {
                "html_file": "temp_results.html",
                "json_file": "temp_results.json",
                "max_listings": search_request.max_listings,
            },
        })
        return config

    def _convert_properties(self, raw_properties: list) -> list[Property]:
        """Convert raw property data to Property model instances."""
        properties = []
        for prop in raw_properties:
            try:
                # Handle different property data formats
                if isinstance(prop, dict):
                    property_obj = Property(
                        id=str(prop.get("id", prop.get("zpid", ""))),
                        address=prop.get("address", ""),
                        price=int(prop.get("price", 0)),
                        sqft=int(prop.get("sqft", prop.get("livingArea", 0))),
                        bedrooms=int(prop.get("bedrooms", prop.get("beds", 0))),
                        bathrooms=int(prop.get("bathrooms", prop.get("baths", 0))),
                        home_type=prop.get("home_type", prop.get("homeType", "")),
                        url=prop.get("url", prop.get("detailUrl", "")),
                        description=prop.get("description"),
                        semantic_score=prop.get("semantic_score"),
                        images=prop.get("images", []),
                        features=prop.get("features", []),
                    )
                    properties.append(property_obj)
            except (ValueError, TypeError) as e:
                logger.warning(f"Failed to convert property: {e}")
                continue

        return properties

    def _generate_summary(self, properties: list[Property]) -> Optional[SearchSummary]:
        """Generate summary statistics from properties."""
        if not properties:
            return None

        prices = [p.price for p in properties if p.price > 0]
        sqfts = [p.sqft for p in properties if p.sqft > 0]

        if not prices or not sqfts:
            return None

        return SearchSummary(
            total_properties=len(properties),
            avg_price=sum(prices) / len(prices),
            avg_sqft=sum(sqfts) / len(sqfts),
            price_range={"min": min(prices), "max": max(prices)},
            sqft_range={"min": min(sqfts), "max": max(sqfts)},
        )

    def _get_demo_properties(self, query: str) -> list[Property]:
        """Generate demo properties based on the search query."""
        import random

        # Base demo properties that will be customized based on query
        base_properties = [
            {
                "id": f"demo_{i}",
                "address": address,
                "price": price,
                "sqft": sqft,
                "bedrooms": bedrooms,
                "bathrooms": bathrooms,
                "home_type": prop_type,
                "url": f"https://example.com/property/demo_{i}",
                "description": desc,
                "semantic_score": random.uniform(0.6, 0.95),
            }
            for i, (address, price, sqft, bedrooms, bathrooms, prop_type, desc) in enumerate([
                ("123 Mission St #4A, San Francisco, CA", 1850000, 1200, 2, 2, "CONDO", "Modern condo with city views"),
                ("456 Valencia St, San Francisco, CA", 1650000, 1100, 2, 1, "CONDO", "Charming Mission District home"),
                ("789 Market St #12B, San Francisco, CA", 2100000, 1400, 2, 2, "CONDO", "Luxury high-rise with amenities"),
                ("321 Castro St, San Francisco, CA", 1750000, 1250, 2, 2, "CONDO", "Bright Castro District condo"),
                ("654 Folsom St #8C, San Francisco, CA", 1950000, 1350, 2, 2, "CONDO", "SOMA loft-style living"),
                ("987 Noe St, San Francisco, CA", 2250000, 1600, 3, 2, "TOWNHOUSE", "Noe Valley townhouse"),
                ("147 Divisadero St, San Francisco, CA", 1550000, 1000, 1, 1, "CONDO", "Trendy Divisadero corridor"),
                ("258 Hayes St, San Francisco, CA", 1800000, 1300, 2, 2, "CONDO", "Hayes Valley sophistication"),
            ])
        ]

        # Customize semantic scores based on query keywords
        query_lower = query.lower()
        for prop in base_properties:
            score_boost = 0

            # Boost scores for matching features
            if any(keyword in query_lower for keyword in ["modern", "luxury", "new"]):
                if "modern" in prop["description"].lower() or "luxury" in prop["description"].lower():
                    score_boost += 0.2

            if any(keyword in query_lower for keyword in ["view", "views", "city"]):
                if "view" in prop["description"].lower():
                    score_boost += 0.15

            if any(keyword in query_lower for keyword in ["bright", "light", "natural"]):
                if "bright" in prop["description"].lower():
                    score_boost += 0.1

            prop["semantic_score"] = min(1.0, prop["semantic_score"] + score_boost)

        # Convert to Property objects
        properties = []
        for prop_data in base_properties:
            try:
                properties.append(Property(**prop_data))
            except Exception as e:
                # Skip malformed properties
                logger.warning(f"Failed to create demo property: {e}")
                continue

        # Sort by semantic score and return top 5
        properties.sort(key=lambda p: p.semantic_score, reverse=True)
        return properties[:5]