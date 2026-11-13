#!/usr/bin/env python3
"""datafiniti_provider.py
Datafiniti API provider for real-time real estate data.
Uses their Scrape API to get live property data from Zillow, Redfin, etc.
"""

import json
import random
import time
from datetime import datetime
from typing import Any, Dict, List, Optional

import requests


class DatafinitiProvider:
    """Datafiniti API provider for real-time real estate data"""
    
    def __init__(self, api_token: str):
        self.api_token = api_token
        self.base_url = "https://api.datafiniti.co/v4"
        self.session = requests.Session()
        self.session.headers.update({
            "Authorization": f"Bearer {api_token}",
            "Content-Type": "application/json"
        })
        
        # Supported real estate domains
        self.supported_domains = [
            "zillow.com",
            "redfin.com", 
            "realtor.com",
            "trulia.com"
        ]
    
    def search_properties(self, filters: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Search for properties using Datafiniti's Scrape API"""
        try:
            print("🔍 Using Datafiniti Scrape API for real-time property data...")
            
            # Build search URLs for different real estate sites
            search_urls = self._build_search_urls(filters)
            
            if not search_urls:
                print("❌ No valid search URLs could be built")
                return []
            
            # Use Datafiniti's Scrape API to get real-time data
            properties = self._scrape_properties(search_urls)
            
            if properties:
                print(f"✅ Datafiniti search successful: {len(properties)} properties found")
            else:
                print("⚠️  Datafiniti search returned no properties")
            
            return properties
            
        except Exception as e:
            print(f"❌ Datafiniti search error: {e}")
            return []
    
    def _build_search_urls(self, filters: Dict[str, Any]) -> List[str]:
        """Build search URLs for different real estate sites"""
        urls = []
        
        # Build Zillow search URL
        zillow_url = self._build_zillow_url(filters)
        if zillow_url:
            urls.append(zillow_url)
        
        # Build Redfin search URL
        redfin_url = self._build_redfin_url(filters)
        if redfin_url:
            urls.append(redfin_url)
        
        # Build Realtor.com search URL
        realtor_url = self._build_realtor_url(filters)
        if realtor_url:
            urls.append(realtor_url)
        
        print(f"🎯 Built {len(urls)} search URLs for Datafiniti")
        return urls
    
    def _build_zillow_url(self, filters: Dict[str, Any]) -> Optional[str]:
        """Build Zillow search URL"""
        try:
            base_url = "https://www.zillow.com/san-francisco-ca/"
            
            # Add filters
            params = []
            
            if filters.get("min_price"):
                params.append(f"p_pri={filters['min_price']}")
            if filters.get("max_price"):
                params.append(f"p_pri={filters['max_price']}")
            if filters.get("min_beds"):
                params.append(f"p_bed={filters['min_beds']}")
            if filters.get("min_baths"):
                params.append(f"p_bath={filters['min_baths']}")
            if filters.get("min_sqft"):
                params.append(f"p_sqft={filters['min_sqft']}")
            if filters.get("max_sqft"):
                params.append(f"p_sqft={filters['max_sqft']}")
            
            # Add home type filters
            home_types = filters.get("home_types", [])
            if "SINGLE_FAMILY" in home_types:
                params.append("p_doz=1")
            if "CONDO" in home_types:
                params.append("p_doz=2")
            if "TOWNHOUSE" in home_types:
                params.append("p_doz=3")
            
            if params:
                base_url += "?" + "&".join(params)
            
            return base_url
            
        except Exception as e:
            print(f"❌ Error building Zillow URL: {e}")
            return None
    
    def _build_redfin_url(self, filters: Dict[str, Any]) -> Optional[str]:
        """Build Redfin search URL"""
        try:
            base_url = "https://www.redfin.com/city/17151/CA/San-Francisco"
            
            params = []
            
            if filters.get("min_price"):
                params.append(f"min-price={filters['min_price']}")
            if filters.get("max_price"):
                params.append(f"max-price={filters['max_price']}")
            if filters.get("min_beds"):
                params.append(f"min-beds={filters['min_beds']}")
            if filters.get("min_baths"):
                params.append(f"min-baths={filters['min_baths']}")
            if filters.get("min_sqft"):
                params.append(f"min-sqft={filters['min_sqft']}")
            if filters.get("max_sqft"):
                params.append(f"max-sqft={filters['max_sqft']}")
            
            if params:
                base_url += "?" + "&".join(params)
            
            return base_url
            
        except Exception as e:
            print(f"❌ Error building Redfin URL: {e}")
            return None
    
    def _build_realtor_url(self, filters: Dict[str, Any]) -> Optional[str]:
        """Build Realtor.com search URL"""
        try:
            base_url = "https://www.realtor.com/realestateandhomes-search/San-Francisco_CA"
            
            params = []
            
            if filters.get("min_price"):
                params.append(f"pmin={filters['min_price']}")
            if filters.get("max_price"):
                params.append(f"pmax={filters['max_price']}")
            if filters.get("min_beds"):
                params.append(f"beds={filters['min_beds']}")
            if filters.get("min_baths"):
                params.append(f"baths={filters['min_baths']}")
            if filters.get("min_sqft"):
                params.append(f"sqft={filters['min_sqft']}")
            if filters.get("max_sqft"):
                params.append(f"sqft={filters['max_sqft']}")
            
            if params:
                base_url += "?" + "&".join(params)
            
            return base_url
            
        except Exception as e:
            print(f"❌ Error building Realtor.com URL: {e}")
            return None
    
    def _scrape_properties(self, urls: List[str]) -> List[Dict[str, Any]]:
        """Use Datafiniti's Scrape API to get property data"""
        try:
            # Datafiniti allows max 10 URLs per request
            if len(urls) > 10:
                urls = urls[:10]
                print(f"⚠️  Limited to 10 URLs (Datafiniti limit)")
            
            # Prepare request payload
            payload = {
                "urls": urls
            }
            
            print(f"🚀 Sending {len(urls)} URLs to Datafiniti Scrape API...")
            
            # Make request to Datafiniti
            response = self.session.post(
                f"{self.base_url}/scrape",
                json=payload,
                timeout=60
            )
            
            if response.status_code == 200:
                data = response.json()
                
                if "data" in data:
                    return self._parse_datafiniti_response(data)
                elif "errors" in data:
                    print(f"❌ Datafiniti API errors: {data['errors']}")
                    return []
                else:
                    print(f"❌ Unexpected Datafiniti response format")
                    return []
            else:
                print(f"❌ Datafiniti API request failed: {response.status_code}")
                print(f"Response: {response.text}")
                return []
                
        except Exception as e:
            print(f"❌ Error calling Datafiniti API: {e}")
            return []
    
    def _parse_datafiniti_response(self, data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Parse Datafiniti API response into property objects"""
        properties = []
        
        for item in data.get("data", []):
            try:
                # Check for errors in this specific URL
                if item.get("errors"):
                    print(f"⚠️  Errors for {item.get('input', 'unknown')}: {item['errors']}")
                    continue
                
                # Parse results from this URL
                results = item.get("results", [])
                for result in results:
                    if result.get("dataType") == "product":  # Real estate listings are often classified as products
                        prop = self._parse_property_result(result, item.get("input", ""))
                        if prop:
                            properties.append(prop)
                
                print(f"✅ Processed {item.get('input', 'unknown')}: {len(results)} results")
                
            except Exception as e:
                print(f"❌ Error parsing Datafiniti item: {e}")
                continue
        
        return properties
    
    def _parse_property_result(self, result: Dict[str, Any], source_url: str) -> Optional[Dict[str, Any]]:
        """Parse individual property result from Datafiniti"""
        try:
            # Extract basic property info
            prop = {
                'zpid': f"df_{result.get('id', random.randint(10000, 99999))}",
                'listing_type': 'for_sale',
                'address': result.get('address', 'Address not available'),
                'price': self._extract_price(result),
                'price_per_sqft': None,
                'beds': self._extract_beds(result),
                'baths': self._extract_baths(result),
                'sqft': self._extract_sqft(result),
                'home_type': self._extract_home_type(result),
                'status': 'FOR_SALE',
                'listed_date': datetime.now().strftime('%Y-%m-%d'),
                'days_on_market': None,
                'broker': result.get('broker', 'N/A'),
                'url': source_url,
                'image_url': result.get('image', ''),
                'latitude': result.get('latitude'),
                'longitude': result.get('longitude'),
                'lot_size': result.get('lotSize'),
                'year_built': result.get('yearBuilt'),
                'semantic_score': 0.0,  # Will be calculated later
                'semantic_matches': [],
                'semantic_explanations': [],
                'source': 'datafiniti',
                'datafiniti_id': result.get('id')
            }
            
            # Calculate price per sqft
            if prop['price'] and prop['sqft'] and prop['sqft'] > 0:
                prop['price_per_sqft'] = round(prop['price'] / prop['sqft'], 0)
            
            return prop
            
        except Exception as e:
            print(f"❌ Error parsing property result: {e}")
            return None
    
    def _extract_price(self, result: Dict[str, Any]) -> Optional[int]:
        """Extract price from Datafiniti result"""
        try:
            # Try different price fields
            if result.get('price'):
                return int(result['price'])
            elif result.get('listPrice'):
                return int(result['listPrice'])
            elif result.get('prices') and result['prices']:
                price_data = result['prices'][0]
                if price_data.get('amountMin'):
                    return int(price_data['amountMin'])
            return None
        except:
            return None
    
    def _extract_beds(self, result: Dict[str, Any]) -> Optional[int]:
        """Extract bedroom count"""
        try:
            if result.get('bedrooms'):
                return int(result['bedrooms'])
            elif result.get('beds'):
                return int(result['beds'])
            return None
        except:
            return None
    
    def _extract_baths(self, result: Dict[str, Any]) -> Optional[int]:
        """Extract bathroom count"""
        try:
            if result.get('bathrooms'):
                return int(result['bathrooms'])
            elif result.get('baths'):
                return int(result['baths'])
            return None
        except:
            return None
    
    def _extract_sqft(self, result: Dict[str, Any]) -> Optional[int]:
        """Extract square footage"""
        try:
            if result.get('squareFootage'):
                return int(result['squareFootage'])
            elif result.get('sqft'):
                return int(result['sqft'])
            elif result.get('livingArea'):
                return int(result['livingArea'])
            return None
        except:
            return None
    
    def _extract_home_type(self, result: Dict[str, Any]) -> str:
        """Extract home type"""
        home_type = result.get('propertyType', '').upper()
        
        if 'SINGLE' in home_type or 'HOUSE' in home_type:
            return 'SINGLE_FAMILY'
        elif 'CONDO' in home_type:
            return 'CONDO'
        elif 'TOWNHOUSE' in home_type:
            return 'TOWNHOUSE'
        elif 'MULTI' in home_type:
            return 'MULTI_FAMILY'
        else:
            return 'UNKNOWN'
    
    def get_property_details(self, property_id: str) -> Optional[Dict[str, Any]]:
        """Get detailed property information"""
        # Datafiniti doesn't have a direct property lookup endpoint
        # We'd need to scrape the individual property URL
        return None
    
    def is_available(self) -> bool:
        """Check if Datafiniti is available"""
        return bool(self.api_token)


# Example configuration
DATAFINITI_CONFIG_EXAMPLE = {
    "datafiniti": {
        "enabled": True,
        "api_token": "your_datafiniti_api_token_here",
        "max_urls_per_request": 10,
        "timeout": 60
    }
}
