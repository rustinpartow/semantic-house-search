# Rental Search Feature

## Overview
Added a complete rental search functionality with a separate page for rentals, allowing users to easily switch between buying and renting properties.

## What Was Added

### 1. **New Rental Search Page** (`/rentals`)
- Dedicated template at `templates/rentals.html`
- Rental-specific UI with appropriate price ranges ($1,000-$10,000/month)
- Different placeholder text and examples for rental searches
- Custom branding: "Rental Search" instead of "Semantic House Search"

### 2. **Navigation Between Buy and Rent**
- **Buy Page** (`/`): Added "Switch to Rent" button in header
- **Rentals Page** (`/rentals`): Added "Switch to Buy" button in header
- Smooth navigation between both pages
- Beautiful glassmorphic toggle buttons with hover effects

### 3. **Backend API Support**
- New route: `GET /rentals` - Renders the rental search page
- New API endpoint: `POST /api/search/rentals` - Handles rental searches
- Unified endpoint: `POST /api/search` - Backwards compatible for buy searches
- All endpoints use the same search service with proper filtering

### 4. **Frontend JavaScript**
- Created `static/js/rentals.js` - Rental-specific search functionality
- Same features as buy page:
  - Interactive map with polygon drawing
  - Like/Love area functionality
  - Semantic search with natural language queries
  - Real-time property visualization
- Rental-specific formatting:
  - Monthly rent display ($X/mo)
  - Appropriate price ranges
  - Rental-specific example queries

### 5. **CSS Styling**
- Added `.mode-toggle-btn` class for navigation buttons
- Added `.header-title-row` for flexible header layout
- Responsive design for mobile devices
- Glassmorphic design with backdrop blur effects
- Smooth hover animations and transitions

## How to Use

### For Users:
1. **Start on Buy Page**: Visit `/` to search for properties to buy
2. **Switch to Rentals**: Click the "Switch to Rent" button in the header
3. **Search for Rentals**: Use natural language to describe your ideal rental
   - Example: "no one above me, pet-friendly, in-unit laundry, near public transit"
4. **Switch Back**: Click "Switch to Buy" to return to property purchases

### For Developers:
```python
# The rental endpoint automatically marks searches as rentals
POST /api/search/rentals
{
    "query": "pet-friendly with parking",
    "min_price": 2000,
    "max_price": 4000,
    "min_sqft": 500,
    "max_sqft": 1200,
    "center": "San Francisco, CA",
    "radius": 2.0
}
```

## File Changes

### New Files:
- `templates/rentals.html` - Rental search page template
- `static/js/rentals.js` - Rental search JavaScript
- `RENTAL_FEATURE.md` - This documentation

### Modified Files:
- `templates/index.html` - Added navigation button
- `src/app.py` - Added `/rentals` route
- `src/api/routes/search.py` - Added rental search endpoint
- `static/css/style.css` - Added toggle button styling

## API Endpoints

### Frontend Routes:
- `GET /` - Property search page (buy)
- `GET /rentals` - Rental search page

### API Routes:
- `POST /api/properties` - Property search (buy)
- `POST /api/search` - Unified search (buy, backwards compatible)
- `POST /api/search/rentals` - Rental search
- `GET /api/neighborhoods` - Get supported neighborhoods

## Features Shared Between Buy and Rent:
- ✅ Semantic natural language search
- ✅ Interactive map with polygon drawing
- ✅ Like/Love area functionality
- ✅ Real-time property visualization
- ✅ Property cards with details
- ✅ Map view of results
- ✅ Responsive design
- ✅ Example query rotation

## Next Steps

To enhance the rental feature, consider:
1. **Add rental-specific filters**:
   - Pet policy
   - Utilities included
   - Lease term length
   - Availability date

2. **Separate data sources**:
   - Use Zillow rentals API
   - Add apartment-specific platforms

3. **Enhanced semantic analysis**:
   - Rental-specific keywords (pet-friendly, lease, deposit, etc.)
   - Landlord vs. property management preferences

4. **User preferences**:
   - Save rental vs. buy preference
   - Different price history for each mode
   - Separate liked areas for rentals vs. purchases

## Testing

Test the feature by:
```bash
# Start the Flask app
cd /Users/rustinpartow/price_per_sqft/property_search
python3 src/app.py

# Visit in browser:
# - http://localhost:5000/ (buy page)
# - http://localhost:5000/rentals (rental page)
```

## Verified Routes:
✅ `/rentals` - Rental search page
✅ `/api/search` - Buy search API
✅ `/api/rentals` - Rental search API

All routes tested and working correctly!

