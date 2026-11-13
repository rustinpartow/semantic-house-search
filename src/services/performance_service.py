"""Performance monitoring and metrics service."""

import time
import threading
from collections import defaultdict, deque
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Any
from contextlib import contextmanager


@dataclass
class PerformanceMetric:
    """Single performance metric."""
    name: str
    value: float
    timestamp: float
    tags: Dict[str, str] = field(default_factory=dict)


@dataclass
class RequestMetrics:
    """Metrics for a single request."""
    request_id: str
    method: str
    path: str
    start_time: float
    end_time: Optional[float] = None
    status_code: Optional[int] = None
    response_size: Optional[int] = None
    error: Optional[str] = None
    custom_metrics: Dict[str, float] = field(default_factory=dict)

    @property
    def duration(self) -> Optional[float]:
        """Calculate request duration."""
        if self.end_time is None:
            return None
        return self.end_time - self.start_time


class PerformanceService:
    """Service for collecting and analyzing performance metrics."""

    def __init__(self, max_history: int = 1000):
        self.max_history = max_history
        self.metrics: deque = deque(maxlen=max_history)
        self.requests: Dict[str, RequestMetrics] = {}
        self.completed_requests: deque = deque(maxlen=max_history)
        self.counters: Dict[str, int] = defaultdict(int)
        self.gauges: Dict[str, float] = {}
        self.timers: Dict[str, List[float]] = defaultdict(list)
        self.lock = threading.Lock()

    def start_request(self, request_id: str, method: str, path: str) -> None:
        """Start tracking a request."""
        with self.lock:
            self.requests[request_id] = RequestMetrics(
                request_id=request_id,
                method=method,
                path=path,
                start_time=time.time()
            )

    def end_request(self, request_id: str, status_code: int,
                   response_size: Optional[int] = None, error: Optional[str] = None) -> None:
        """End tracking a request."""
        with self.lock:
            if request_id in self.requests:
                request = self.requests[request_id]
                request.end_time = time.time()
                request.status_code = status_code
                request.response_size = response_size
                request.error = error

                # Move to completed requests
                self.completed_requests.append(request)
                del self.requests[request_id]

                # Update counters
                self.counters[f"requests.{request.method.lower()}"] += 1
                self.counters[f"responses.{status_code}"] += 1

                if error:
                    self.counters["errors.total"] += 1

                # Update timers
                if request.duration:
                    self.timers["request_duration"].append(request.duration)

    def add_custom_metric(self, request_id: str, name: str, value: float) -> None:
        """Add a custom metric to a request."""
        with self.lock:
            if request_id in self.requests:
                self.requests[request_id].custom_metrics[name] = value

    def record_metric(self, name: str, value: float, tags: Optional[Dict[str, str]] = None) -> None:
        """Record a general metric."""
        metric = PerformanceMetric(
            name=name,
            value=value,
            timestamp=time.time(),
            tags=tags or {}
        )

        with self.lock:
            self.metrics.append(metric)

    def increment_counter(self, name: str, value: int = 1) -> None:
        """Increment a counter."""
        with self.lock:
            self.counters[name] += value

    def set_gauge(self, name: str, value: float) -> None:
        """Set a gauge value."""
        with self.lock:
            self.gauges[name] = value

    def record_timer(self, name: str, duration: float) -> None:
        """Record a timer value."""
        with self.lock:
            self.timers[name].append(duration)
            # Keep only recent values
            if len(self.timers[name]) > 100:
                self.timers[name] = self.timers[name][-100:]

    @contextmanager
    def measure_time(self, name: str):
        """Context manager to measure execution time."""
        start_time = time.time()
        try:
            yield
        finally:
            duration = time.time() - start_time
            self.record_timer(name, duration)

    def get_request_stats(self) -> Dict[str, Any]:
        """Get request statistics."""
        with self.lock:
            if not self.completed_requests:
                return {"total_requests": 0}

            durations = [r.duration for r in self.completed_requests if r.duration]
            status_codes = [r.status_code for r in self.completed_requests]
            errors = [r for r in self.completed_requests if r.error]

            stats = {
                "total_requests": len(self.completed_requests),
                "active_requests": len(self.requests),
                "error_count": len(errors),
                "error_rate": len(errors) / len(self.completed_requests) * 100 if self.completed_requests else 0,
            }

            if durations:
                stats.update({
                    "avg_duration": sum(durations) / len(durations),
                    "min_duration": min(durations),
                    "max_duration": max(durations),
                    "p95_duration": self._percentile(durations, 95),
                    "p99_duration": self._percentile(durations, 99),
                })

            # Status code breakdown
            status_breakdown = {}
            for code in status_codes:
                status_breakdown[str(code)] = status_breakdown.get(str(code), 0) + 1
            stats["status_codes"] = status_breakdown

            return stats

    def get_timer_stats(self, name: str) -> Dict[str, float]:
        """Get statistics for a specific timer."""
        with self.lock:
            values = self.timers.get(name, [])
            if not values:
                return {}

            return {
                "count": len(values),
                "avg": sum(values) / len(values),
                "min": min(values),
                "max": max(values),
                "p50": self._percentile(values, 50),
                "p95": self._percentile(values, 95),
                "p99": self._percentile(values, 99),
            }

    def get_all_stats(self) -> Dict[str, Any]:
        """Get all performance statistics."""
        with self.lock:
            return {
                "requests": self.get_request_stats(),
                "counters": dict(self.counters),
                "gauges": dict(self.gauges),
                "timers": {name: self.get_timer_stats(name) for name in self.timers},
                "system": {
                    "metrics_count": len(self.metrics),
                    "active_requests": len(self.requests),
                    "completed_requests": len(self.completed_requests),
                },
            }

    def _percentile(self, values: List[float], percentile: int) -> float:
        """Calculate percentile of values."""
        if not values:
            return 0.0

        sorted_values = sorted(values)
        index = int(len(sorted_values) * percentile / 100)
        return sorted_values[min(index, len(sorted_values) - 1)]

    def clear_stats(self) -> None:
        """Clear all statistics."""
        with self.lock:
            self.metrics.clear()
            self.requests.clear()
            self.completed_requests.clear()
            self.counters.clear()
            self.gauges.clear()
            self.timers.clear()


# Global performance service instance
performance_service = PerformanceService()