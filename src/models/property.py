"""Property data models."""

from dataclasses import dataclass
from datetime import datetime
from typing import Dict, List, Optional, Union


@dataclass
class SearchFilters:
    """Search filter parameters."""

    min_price: int
    max_price: int
    min_sqft: int
    max_sqft: int
    home_types: List[str]
    include_sold: bool = False
    max_sold_age_months: int = 6


@dataclass
class SearchArea:
    """Search area configuration."""

    center: str
    radius_miles: float
    auto_bounds: bool = True


@dataclass
class SemanticConfig:
    """Semantic search configuration."""

    enable_semantic_search: bool = True
    semantic_weight: float = 0.3
    max_semantic_results: int = 100
    min_semantic_score: float = 0.0


@dataclass
class SearchRequest:
    """Property search request model."""

    query: str
    filters: SearchFilters
    search_area: SearchArea
    semantic: SemanticConfig
    max_listings: int = 200

    @classmethod
    def from_api_request(cls, data: Dict[str, Union[str, int, float]]) -> "SearchRequest":
        """Create SearchRequest from API request data."""
        filters = SearchFilters(
            min_price=data.get("min_price", 1000000),
            max_price=data.get("max_price", 2000000),
            min_sqft=data.get("min_sqft", 1000),
            max_sqft=data.get("max_sqft", 2000),
            home_types=data.get("home_types", ["CONDO", "SINGLE_FAMILY", "TOWNHOUSE"]),
            include_sold=data.get("include_sold", False),
            max_sold_age_months=data.get("max_sold_age_months", 6),
        )

        search_area = SearchArea(
            center=data.get("center", "San Francisco, CA"),
            radius_miles=data.get("radius", 2.0),
            auto_bounds=data.get("auto_bounds", True),
        )

        semantic = SemanticConfig(
            enable_semantic_search=data.get("enable_semantic_search", True),
            semantic_weight=data.get("semantic_weight", 0.3),
            max_semantic_results=data.get("max_semantic_results", 100),
            min_semantic_score=data.get("min_semantic_score", 0.0),
        )

        return cls(
            query=data.get("query", ""),
            filters=filters,
            search_area=search_area,
            semantic=semantic,
            max_listings=data.get("max_listings", 200),
        )


@dataclass
class Property:
    """Property listing data model."""

    id: str
    address: str
    price: int
    sqft: int
    bedrooms: int
    bathrooms: int
    home_type: str
    url: str
    listing_date: Optional[datetime] = None
    description: Optional[str] = None
    semantic_score: Optional[float] = None
    images: Optional[List[str]] = None
    features: Optional[List[str]] = None


@dataclass
class SearchSummary:
    """Search result summary statistics."""

    total_properties: int
    avg_price: float
    avg_sqft: float
    price_range: Dict[str, int]
    sqft_range: Dict[str, int]


@dataclass
class SearchResponse:
    """Property search response model."""

    success: bool
    query: str
    properties: List[Property]
    summary: Optional[SearchSummary] = None
    interpreted_filters: Optional[Dict] = None
    search_date: Optional[str] = None
    error: Optional[str] = None
    is_demo_data: bool = False