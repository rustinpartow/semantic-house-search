"""Caching service for performance optimization."""

import json
import time
from typing import Any, Dict, Optional
from dataclasses import dataclass
from threading import Lock


@dataclass
class CacheEntry:
    """Cache entry with expiration."""
    data: Any
    expires_at: float
    created_at: float


class MemoryCache:
    """Simple in-memory cache with TTL support."""

    def __init__(self, default_ttl: int = 300):  # 5 minutes default
        self.cache: Dict[str, CacheEntry] = {}
        self.default_ttl = default_ttl
        self.lock = Lock()
        self.stats = {
            "hits": 0,
            "misses": 0,
            "sets": 0,
            "deletes": 0,
        }

    def get(self, key: str) -> Optional[Any]:
        """Get value from cache."""
        with self.lock:
            entry = self.cache.get(key)
            if not entry:
                self.stats["misses"] += 1
                return None

            # Check if expired
            if time.time() > entry.expires_at:
                del self.cache[key]
                self.stats["misses"] += 1
                return None

            self.stats["hits"] += 1
            return entry.data

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        """Set value in cache with TTL."""
        if ttl is None:
            ttl = self.default_ttl

        expires_at = time.time() + ttl
        created_at = time.time()

        with self.lock:
            self.cache[key] = CacheEntry(
                data=value,
                expires_at=expires_at,
                created_at=created_at
            )
            self.stats["sets"] += 1

    def delete(self, key: str) -> bool:
        """Delete key from cache."""
        with self.lock:
            if key in self.cache:
                del self.cache[key]
                self.stats["deletes"] += 1
                return True
            return False

    def clear(self) -> None:
        """Clear all cache entries."""
        with self.lock:
            self.cache.clear()

    def cleanup_expired(self) -> int:
        """Remove expired entries and return count."""
        current_time = time.time()
        expired_keys = []

        with self.lock:
            for key, entry in self.cache.items():
                if current_time > entry.expires_at:
                    expired_keys.append(key)

            for key in expired_keys:
                del self.cache[key]

        return len(expired_keys)

    def get_stats(self) -> Dict[str, Any]:
        """Get cache statistics."""
        with self.lock:
            total_requests = self.stats["hits"] + self.stats["misses"]
            hit_rate = (self.stats["hits"] / total_requests * 100) if total_requests > 0 else 0

            return {
                **self.stats,
                "size": len(self.cache),
                "hit_rate": round(hit_rate, 2),
                "total_requests": total_requests,
            }


class CacheService:
    """High-level caching service."""

    def __init__(self):
        # Different caches for different data types
        self.property_cache = MemoryCache(default_ttl=600)  # 10 minutes for property data
        self.search_cache = MemoryCache(default_ttl=300)    # 5 minutes for search results
        self.api_cache = MemoryCache(default_ttl=60)        # 1 minute for API responses

    def cache_search_results(self, search_params: Dict[str, Any], results: Any) -> None:
        """Cache search results."""
        cache_key = self._generate_search_key(search_params)
        self.search_cache.set(cache_key, results)

    def get_cached_search_results(self, search_params: Dict[str, Any]) -> Optional[Any]:
        """Get cached search results."""
        cache_key = self._generate_search_key(search_params)
        return self.search_cache.get(cache_key)

    def cache_property_data(self, property_id: str, data: Any) -> None:
        """Cache property data."""
        self.property_cache.set(f"property:{property_id}", data)

    def get_cached_property_data(self, property_id: str) -> Optional[Any]:
        """Get cached property data."""
        return self.property_cache.get(f"property:{property_id}")

    def cache_api_response(self, url: str, response: Any, ttl: int = 60) -> None:
        """Cache external API response."""
        cache_key = f"api:{hash(url)}"
        self.api_cache.set(cache_key, response, ttl)

    def get_cached_api_response(self, url: str) -> Optional[Any]:
        """Get cached API response."""
        cache_key = f"api:{hash(url)}"
        return self.api_cache.get(cache_key)

    def _generate_search_key(self, search_params: Dict[str, Any]) -> str:
        """Generate cache key for search parameters."""
        # Create a normalized key from search parameters
        key_data = {
            "query": search_params.get("query", ""),
            "filters": search_params.get("filters", {}),
            "search_area": search_params.get("search_area", {}),
            "max_listings": search_params.get("max_listings", 200),
        }

        # Convert to JSON string for consistent hashing
        key_str = json.dumps(key_data, sort_keys=True)
        return f"search:{hash(key_str)}"

    def get_all_stats(self) -> Dict[str, Any]:
        """Get statistics for all caches."""
        return {
            "property_cache": self.property_cache.get_stats(),
            "search_cache": self.search_cache.get_stats(),
            "api_cache": self.api_cache.get_stats(),
        }

    def clear_all(self) -> None:
        """Clear all caches."""
        self.property_cache.clear()
        self.search_cache.clear()
        self.api_cache.clear()

    def cleanup_all_expired(self) -> Dict[str, int]:
        """Cleanup expired entries in all caches."""
        return {
            "property_cache": self.property_cache.cleanup_expired(),
            "search_cache": self.search_cache.cleanup_expired(),
            "api_cache": self.api_cache.cleanup_expired(),
        }


# Global cache service instance
cache_service = CacheService()