#!/usr/bin/env python3
"""semantic_analyzer.py
Simplified semantic analyzer for property search
"""

import json
import os
from typing import Any, Dict, List, Optional, Tuple

import openai


class SemanticAnalyzer:
    """Semantic analyzer for property search queries"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.openai_client = openai.OpenAI(
            api_key=os.getenv('OPENAI_API_KEY', config.get('openai_api_key', ''))
        )
        self.model = config.get('semantic', {}).get('openai_model', 'gpt-4o-mini')
        self.max_tokens = config.get('semantic', {}).get('max_tokens', 800)
    
    def analyze_query_intent(self, query: str) -> Dict[str, Any]:
        """Analyze the intent of a natural language query"""
        try:
            system_prompt = """Analyze real estate query. Return ONLY valid JSON like: {"home_type_preferences": ["SINGLE_FAMILY"], "privacy_level": 4, "explanation": "brief"}"""
            
            response = self.openai_client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": query}
                ],
                max_tokens=self.max_tokens
            )
            
            content = response.choices[0].message.content.strip()
            
            # Try to parse JSON response
            try:
                intent = json.loads(content)
                intent["_original_query"] = query
                return intent
            except json.JSONDecodeError:
                # Fallback to basic analysis
                return self._fallback_intent_analysis(query)
                
        except Exception as e:
            print(f"❌ Error in semantic analysis: {e}")
            return self._fallback_intent_analysis(query)
    
    def score_property_relevance(self, property_data: Dict[str, Any], query: str, intent: Dict[str, Any]) -> Tuple[float, List[str], List[str]]:
        """Score how well a property matches the semantic query"""
        try:
            system_prompt = """Score property match. Return ONLY valid JSON like: {"relevance_score": 0.5, "positive_matches": ["good match"], "negative_aspects": ["some concern"]}"""
            
            property_summary = f"Address: {property_data.get('address', 'N/A')}, Type: {property_data.get('home_type', 'N/A')}, Price: ${property_data.get('price', 0):,}, Beds: {property_data.get('beds', 0)}, Baths: {property_data.get('baths', 0)}, Sqft: {property_data.get('sqft', 0)}"
            
            response = self.openai_client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Query: {query}\nProperty: {property_summary}\nIntent: {json.dumps(intent)}"}
                ],
                max_tokens=self.max_tokens
            )
            
            content = response.choices[0].message.content.strip()
            
            try:
                result = json.loads(content)
                score = result.get("relevance_score", 0.0)
                positive_matches = result.get("positive_matches", [])
                negative_aspects = result.get("negative_aspects", [])
                return score, positive_matches, negative_aspects
            except json.JSONDecodeError:
                return self._fallback_property_scoring(property_data, query, intent)
                
        except Exception as e:
            print(f"❌ Error in property scoring: {e}")
            return self._fallback_property_scoring(property_data, query, intent)
    
    def _fallback_intent_analysis(self, query: str) -> Dict[str, Any]:
        """Fallback intent analysis when OpenAI fails"""
        query_lower = query.lower()
        
        intent = {
            "home_type_preferences": [],
            "privacy_level": 3,
            "explanation": "Fallback analysis",
            "_original_query": query
        }
        
        if "no one above" in query_lower or "no one living above" in query_lower:
            intent["home_type_preferences"] = ["SINGLE_FAMILY", "TOWNHOUSE"]
            intent["privacy_level"] = 5
            intent["explanation"] = "Prefers top floor or standalone property"
        
        if "luxury" in query_lower:
            intent["home_type_preferences"] = ["SINGLE_FAMILY", "CONDO"]
            intent["privacy_level"] = 4
            intent["explanation"] = "Luxury property preference"
        
        if "dining" in query_lower:
            intent["home_type_preferences"] = ["SINGLE_FAMILY", "CONDO"]
            intent["privacy_level"] = 3
            intent["explanation"] = "Dining area preference"
        
        return intent
    
    def _fallback_property_scoring(self, property_data: Dict[str, Any], query: str, intent: Dict[str, Any]) -> Tuple[float, List[str], List[str]]:
        """Fallback property scoring when OpenAI fails"""
        query_lower = query.lower()
        score = 0.5  # Default neutral score
        
        positive_matches = []
        negative_aspects = []
        
        # Check for "no one above" preference
        if "no one above" in query_lower or "no one living above" in query_lower:
            if property_data.get('home_type') == 'SINGLE_FAMILY':
                score += 0.3
                positive_matches.append("Single family home - no one above")
            elif property_data.get('home_type') == 'TOWNHOUSE':
                score += 0.2
                positive_matches.append("Townhouse - likely top floor")
            else:
                score -= 0.2
                negative_aspects.append("Multi-unit building - people above")
        
        # Check for luxury preference
        if "luxury" in query_lower:
            price = property_data.get('price', 0)
            if price > 2000000:
                score += 0.2
                positive_matches.append("High-end price point")
            elif price < 1000000:
                score -= 0.1
                negative_aspects.append("Below luxury price range")
        
        # Check for dining preference
        if "dining" in query_lower:
            sqft = property_data.get('sqft', 0)
            if sqft > 1500:
                score += 0.1
                positive_matches.append("Large enough for dining area")
            else:
                score -= 0.1
                negative_aspects.append("May be too small for dining")
        
        # Normalize score to 0-1 range
        score = max(0.0, min(1.0, score))
        
        return score, positive_matches, negative_aspects
