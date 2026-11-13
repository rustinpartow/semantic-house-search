#!/usr/bin/env python3
"""test_datafiniti.py
Test script for Datafiniti integration
"""

import json
import os

from datafiniti_provider import DatafinitiProvider


def test_datafiniti_integration():
    """Test Datafiniti provider integration"""
    
    # Check if API token is set
    api_token = os.getenv('DATAFINITI_API_TOKEN')
    if not api_token:
        print("❌ DATAFINITI_API_TOKEN environment variable not set")
        print("💡 Set it with: export DATAFINITI_API_TOKEN='your_token_here'")
        return False
    
    print("🔍 Testing Datafiniti integration...")
    
    # Initialize provider
    provider = DatafinitiProvider(api_token)
    
    if not provider.is_available():
        print("❌ Datafiniti provider not available")
        return False
    
    print("✅ Datafiniti provider initialized")
    
    # Test filters
    test_filters = {
        "home_types": ["SINGLE_FAMILY", "CONDO"],
        "min_price": 1000000,
        "max_price": 2000000,
        "min_beds": 2,
        "min_baths": 1,
        "min_sqft": 1000,
        "max_sqft": 2000
    }
    
    print("🎯 Testing search with filters:", json.dumps(test_filters, indent=2))
    
    # Test URL building
    urls = provider._build_search_urls(test_filters)
    print(f"🔗 Built {len(urls)} search URLs:")
    for url in urls:
        print(f"   - {url}")
    
    # Test property parsing (without making actual API calls)
    print("\n🧪 Testing property parsing...")
    
    # Mock Datafiniti response
    mock_response = {
        "data": [
            {
                "input": "https://www.zillow.com/san-francisco-ca/",
                "finalized_url": "https://www.zillow.com/san-francisco-ca/",
                "results": [
                    {
                        "dataType": "product",
                        "id": "test_001",
                        "address": "123 Test St, San Francisco, CA",
                        "price": 1500000,
                        "bedrooms": 2,
                        "bathrooms": 2,
                        "squareFootage": 1200,
                        "propertyType": "Condo"
                    }
                ],
                "errors": [],
                "credits_charged": 1
            }
        ]
    }
    
    # Parse mock response
    properties = provider._parse_datafiniti_response(mock_response)
    
    if properties:
        print(f"✅ Successfully parsed {len(properties)} properties")
        for prop in properties:
            print(f"   📍 {prop['address']} - ${prop['price']:,} - {prop['beds']}b/{prop['baths']}ba - {prop['sqft']}sqft")
    else:
        print("❌ Failed to parse properties")
        return False
    
    print("\n🎉 Datafiniti integration test completed successfully!")
    return True

if __name__ == "__main__":
    test_datafiniti_integration()
