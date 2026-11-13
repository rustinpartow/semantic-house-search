#!/usr/bin/env python3
"""spatial_analyzer.py
Simplified spatial analyzer for property search
"""

import json
import math
from typing import Any, Dict, List, Tuple


class SpatialAnalyzer:
    """Spatial analyzer for property location scoring"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.default_radius = config.get('spatial', {}).get('default_radius', 2.0)
        self.weight_decay = config.get('spatial', {}).get('weight_decay', 0.8)
    
    def load_preferences(self, preferences_data: Dict[str, Any]) -> Dict[str, Any]:
        """Load and parse spatial preferences"""
        try:
            if isinstance(preferences_data, dict):
                # Handle both formats
                if 'center' in preferences_data and 'radius' in preferences_data:
                    # New format: {center: {lat, lng}, radius: float}
                    center = preferences_data['center']
                    if isinstance(center, dict) and 'latitude' in center and 'longitude' in center:
                        return {
                            'center': {
                                'latitude': float(center['latitude']),
                                'longitude': float(center['longitude'])
                            },
                            'radius': float(preferences_data.get('radius', self.default_radius)),
                            'alpha': float(preferences_data.get('alpha', 1.0)),
                            'type': preferences_data.get('type', 'gaussian')
                        }
                    elif isinstance(center, str):
                        # Handle string coordinates
                        try:
                            lat, lng = map(float, center.split(','))
                            return {
                                'center': {'latitude': lat, 'longitude': lng},
                                'radius': float(preferences_data.get('radius', self.default_radius)),
                                'alpha': float(preferences_data.get('alpha', 1.0)),
                                'type': preferences_data.get('type', 'gaussian')
                            }
                        except:
                            pass
                
                # Fallback to default San Francisco center
                return {
                    'center': {'latitude': 37.7749, 'longitude': -122.4194},
                    'radius': self.default_radius,
                    'alpha': 1.0,
                    'type': 'gaussian'
                }
            
            return {
                'center': {'latitude': 37.7749, 'longitude': -122.4194},
                'radius': self.default_radius,
                'alpha': 1.0,
                'type': 'gaussian'
            }
            
        except Exception as e:
            print(f"❌ Error loading spatial preferences: {e}")
            return {
                'center': {'latitude': 37.7749, 'longitude': -122.4194},
                'radius': self.default_radius,
                'alpha': 1.0,
                'type': 'gaussian'
            }
    
    def calculate_distance(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        """Calculate distance between two points using Haversine formula"""
        try:
            # Convert to radians
            lat1_rad = math.radians(lat1)
            lon1_rad = math.radians(lon1)
            lat2_rad = math.radians(lat2)
            lon2_rad = math.radians(lon2)
            
            # Haversine formula
            dlat = lat2_rad - lat1_rad
            dlon = lon2_rad - lon1_rad
            
            a = math.sin(dlat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon/2)**2
            c = 2 * math.asin(math.sqrt(a))
            
            # Earth's radius in miles
            radius = 3959
            
            return radius * c
            
        except Exception as e:
            print(f"❌ Error calculating distance: {e}")
            return 999.0  # Return large distance on error
    
    def score_location(self, property_data: Dict[str, Any], preferences: Dict[str, Any]) -> float:
        """Score property location based on spatial preferences"""
        try:
            if not preferences or 'center' not in preferences:
                return 0.5  # Neutral score if no preferences
            
            # Get property coordinates
            prop_lat = property_data.get('latitude')
            prop_lon = property_data.get('longitude')
            
            if prop_lat is None or prop_lon is None:
                return 0.5  # Neutral score if no coordinates
            
            # Get preference center
            center_lat = preferences['center']['latitude']
            center_lon = preferences['center']['longitude']
            radius = preferences.get('radius', self.default_radius)
            
            # Calculate distance
            distance = self.calculate_distance(center_lat, center_lon, prop_lat, prop_lon)
            
            # Score based on distance (closer = higher score)
            if distance <= radius:
                # Within preferred radius
                score = 1.0 - (distance / radius) * 0.3  # 0.7 to 1.0
            else:
                # Outside preferred radius
                score = max(0.0, 1.0 - (distance - radius) * 0.1)  # Decay with distance
            
            return max(0.0, min(1.0, score))
            
        except Exception as e:
            print(f"❌ Error in location scoring: {e}")
            return 0.5  # Neutral score on error
    
    def get_neighborhood_info(self, lat: float, lon: float) -> Dict[str, Any]:
        """Get neighborhood information for coordinates"""
        try:
            # Simple neighborhood mapping for San Francisco
            neighborhoods = {
                'Mission District': {'lat': 37.7599, 'lon': -122.4148, 'radius': 0.3},
                'SOMA': {'lat': 37.7749, 'lon': -122.4194, 'radius': 0.2},
                'Financial District': {'lat': 37.7925, 'lon': -122.3989, 'radius': 0.2},
                'Castro': {'lat': 37.7609, 'lon': -122.4350, 'radius': 0.2},
                'Noe Valley': {'lat': 37.7508, 'lon': -122.4337, 'radius': 0.3},
                'Bernal Heights': {'lat': 37.7441, 'lon': -122.4158, 'radius': 0.3},
                'Potrero Hill': {'lat': 37.7581, 'lon': -122.3969, 'radius': 0.3},
                'Hayes Valley': {'lat': 37.7769, 'lon': -122.4269, 'radius': 0.2},
                'Marina': {'lat': 37.8025, 'lon': -122.4350, 'radius': 0.3},
                'Russian Hill': {'lat': 37.8019, 'lon': -122.4194, 'radius': 0.2}
            }
            
            for name, info in neighborhoods.items():
                dist = self.calculate_distance(lat, lon, info['lat'], info['lon'])
                if dist <= info['radius']:
                    return {
                        'name': name,
                        'distance': dist,
                        'type': 'residential'
                    }
            
            return {
                'name': 'Other',
                'distance': 0.0,
                'type': 'residential'
            }
            
        except Exception as e:
            print(f"❌ Error getting neighborhood info: {e}")
            return {
                'name': 'Unknown',
                'distance': 0.0,
                'type': 'residential'
            }
