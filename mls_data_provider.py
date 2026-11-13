#!/usr/bin/env python3
"""mls_data_provider.py
MLS (Multiple Listing Service) data provider for real estate data.
Supports multiple MLS providers including CRMLS, RMLS, and others.
"""

import json
import os
import time
from abc import ABC, abstractmethod
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Tuple

import requests


class MLSProvider(ABC):
    """Abstract base class for MLS providers"""
    
    @abstractmethod
    def authenticate(self) -> bool:
        """Authenticate with the MLS service"""
        pass
    
    @abstractmethod
    def search_properties(self, filters: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Search for properties using MLS filters"""
        pass
    
    @abstractmethod
    def get_property_details(self, property_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed property information"""
        pass


class CRMLSProvider(MLSProvider):
    """CRMLS (California Regional MLS) provider"""
    
    def __init__(self, api_key: str, api_secret: str, region: str = "CA"):
        self.api_key = api_key
        self.api_secret = api_secret
        self.region = region
        self.base_url = "https://api.crmls.org"
        self.access_token = None
        self.session = requests.Session()
    
    def authenticate(self) -> bool:
        """Authenticate with CRMLS API"""
        try:
            auth_url = f"{self.base_url}/oauth/token"
            auth_data = {
                "grant_type": "client_credentials",
                "client_id": self.api_key,
                "client_secret": self.api_secret
            }
            
            response = self.session.post(auth_url, data=auth_data, timeout=30)
            if response.status_code == 200:
                token_data = response.json()
                self.access_token = token_data.get("access_token")
                self.session.headers.update({
                    "Authorization": f"Bearer {self.access_token}",
                    "Content-Type": "application/json"
                })
                print("✅ CRMLS authentication successful")
                return True
            else:
                print(f"❌ CRMLS authentication failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ CRMLS authentication error: {e}")
            return False
    
    def search_properties(self, filters: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Search CRMLS for properties"""
        if not self.access_token:
            if not self.authenticate():
                return []
        
        try:
            search_url = f"{self.base_url}/v1/properties/search"
            
            # Convert our filters to CRMLS format
            mls_filters = self._convert_filters_to_mls(filters)
            
            response = self.session.post(search_url, json=mls_filters, timeout=30)
            if response.status_code == 200:
                data = response.json()
                properties = self._parse_mls_properties(data)
                print(f"✅ Found {len(properties)} properties from CRMLS")
                return properties
            else:
                print(f"❌ CRMLS search failed: {response.status_code}")
                return []
                
        except Exception as e:
            print(f"❌ CRMLS search error: {e}")
            return []
    
    def _convert_filters_to_mls(self, filters: Dict[str, Any]) -> Dict[str, Any]:
        """Convert our filter format to CRMLS API format"""
        mls_filters = {
            "PropertyType": [],
            "ListPrice": {},
            "LivingArea": {},
            "BedroomsTotal": {},
            "BathroomsTotalInteger": {},
            "City": [],
            "PostalCode": [],
            "ListingContractDate": {},
            "StandardStatus": "Active"  # Active listings only
        }
        
        # Convert home types
        home_type_mapping = {
            "SINGLE_FAMILY": "Residential",
            "CONDO": "Condo",
            "TOWNHOUSE": "Townhouse"
        }
        
        if filters.get("home_types"):
            for ht in filters["home_types"]:
                if ht in home_type_mapping:
                    mls_filters["PropertyType"].append(home_type_mapping[ht])
        
        # Convert price range
        if filters.get("min_price") or filters.get("max_price"):
            if filters.get("min_price"):
                mls_filters["ListPrice"]["Min"] = filters["min_price"]
            if filters.get("max_price"):
                mls_filters["ListPrice"]["Max"] = filters["max_price"]
        
        # Convert square footage
        if filters.get("min_sqft") or filters.get("max_sqft"):
            if filters.get("min_sqft"):
                mls_filters["LivingArea"]["Min"] = filters["min_sqft"]
            if filters.get("max_sqft"):
                mls_filters["LivingArea"]["Max"] = filters["max_sqft"]
        
        # Convert bedrooms/bathrooms
        if filters.get("min_beds"):
            mls_filters["BedroomsTotal"]["Min"] = filters["min_beds"]
        if filters.get("min_baths"):
            mls_filters["BathroomsTotalInteger"]["Min"] = filters["min_baths"]
        
        return mls_filters
    
    def _parse_mls_properties(self, mls_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Parse CRMLS property data into our standard format"""
        properties = []
        
        if "Properties" not in mls_data:
            return properties
        
        for mls_prop in mls_data["Properties"]:
            prop = {
                'zpid': mls_prop.get('ListingKey', f"mls_{mls_prop.get('ListingId', 'unknown')}"),
                'listing_type': 'for_sale',
                'address': f"{mls_prop.get('PropertyAddress', {}).get('StreetNumber', '')} {mls_prop.get('PropertyAddress', {}).get('StreetName', '')}",
                'price': mls_prop.get('ListPrice'),
                'price_per_sqft': None,
                'beds': mls_prop.get('BedroomsTotal'),
                'baths': mls_prop.get('BathroomsTotalInteger'),
                'sqft': mls_prop.get('LivingArea'),
                'home_type': self._map_mls_home_type(mls_prop.get('PropertyType')),
                'status': 'FOR_SALE',
                'listed_date': mls_prop.get('ListingContractDate'),
                'days_on_market': None,  # Calculate from listed_date
                'broker': mls_prop.get('ListOfficeName', 'N/A'),
                'url': f"https://crmls.org/listing/{mls_prop.get('ListingId')}",
                'image_url': mls_prop.get('Media', [{}])[0].get('MediaURL', ''),
                'latitude': mls_prop.get('PropertyAddress', {}).get('Latitude'),
                'longitude': mls_prop.get('PropertyAddress', {}).get('Longitude'),
                'lot_size': mls_prop.get('LotSizeAcres'),
                'year_built': mls_prop.get('YearBuilt'),
                'semantic_score': 0.0,  # Will be calculated later
                'semantic_matches': [],
                'semantic_explanations': []
            }
            
            # Calculate price per sqft
            if prop['price'] and prop['sqft'] and prop['sqft'] > 0:
                prop['price_per_sqft'] = round(prop['price'] / prop['sqft'], 0)
            
            # Calculate days on market
            if prop['listed_date']:
                try:
                    listed_date = datetime.fromisoformat(prop['listed_date'].replace('Z', '+00:00'))
                    prop['days_on_market'] = (datetime.now() - listed_date).days
                except:
                    pass
            
            properties.append(prop)
        
        return properties
    
    def _map_mls_home_type(self, mls_type: str) -> str:
        """Map CRMLS property types to our standard format"""
        mapping = {
            "Residential": "SINGLE_FAMILY",
            "Condo": "CONDO", 
            "Townhouse": "TOWNHOUSE",
            "Multi-Family": "MULTI_FAMILY"
        }
        return mapping.get(mls_type, "Unknown")
    
    def get_property_details(self, property_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed property information from CRMLS"""
        if not self.access_token:
            if not self.authenticate():
                return None
        
        try:
            detail_url = f"{self.base_url}/v1/properties/{property_id}"
            response = self.session.get(detail_url, timeout=30)
            
            if response.status_code == 200:
                return response.json()
            else:
                print(f"❌ CRMLS property details failed: {response.status_code}")
                return None
                
        except Exception as e:
            print(f"❌ CRMLS property details error: {e}")
            return None


class MLSDataProvider:
    """Main MLS data provider that manages multiple MLS services"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.providers = {}
        self.active_provider = None
        
        # Initialize MLS providers based on configuration
        self._initialize_providers()
    
    def _initialize_providers(self):
        """Initialize available MLS providers"""
        mls_config = self.config.get("mls", {})
        
        # Initialize CRMLS if configured
        if mls_config.get("crmls", {}).get("enabled", False):
            crmls_config = mls_config["crmls"]
            self.providers["crmls"] = CRMLSProvider(
                api_key=crmls_config["api_key"],
                api_secret=crmls_config["api_secret"],
                region=crmls_config.get("region", "CA")
            )
            print("✅ CRMLS provider initialized")
        
        # Set active provider (prioritize CRMLS for California)
        if "crmls" in self.providers:
            self.active_provider = "crmls"
            print("🎯 CRMLS set as active MLS provider")
        elif self.providers:
            self.active_provider = list(self.providers.keys())[0]
            print(f"🎯 {self.active_provider.upper()} set as active MLS provider")
        else:
            print("⚠️  No MLS providers configured")
    
    def search_properties(self, filters: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Search for properties using the active MLS provider"""
        if not self.active_provider or self.active_provider not in self.providers:
            print("❌ No active MLS provider available")
            return []
        
        provider = self.providers[self.active_provider]
        
        # Try to authenticate if needed
        if not provider.access_token:
            if not provider.authenticate():
                print(f"❌ Failed to authenticate with {self.active_provider}")
                return []
        
        # Search for properties
        properties = provider.search_properties(filters)
        
        if properties:
            print(f"✅ MLS search successful: {len(properties)} properties found")
        else:
            print("⚠️  MLS search returned no properties")
        
        return properties
    
    def get_property_details(self, property_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed property information"""
        if not self.active_provider or self.active_provider not in self.providers:
            return None
        
        provider = self.providers[self.active_provider]
        return provider.get_property_details(property_id)
    
    def is_available(self) -> bool:
        """Check if MLS data is available"""
        return self.active_provider is not None and self.active_provider in self.providers


# Example configuration
MLS_CONFIG_EXAMPLE = {
    "mls": {
        "crmls": {
            "enabled": True,
            "api_key": "your_crmls_api_key",
            "api_secret": "your_crmls_api_secret",
            "region": "CA"
        }
    }
}
