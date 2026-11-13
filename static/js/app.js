// Semantic House Search Frontend JavaScript

class SemanticHouseSearch {
    constructor() {
        this.form = document.getElementById('searchForm');
        this.loading = document.getElementById('loading');
        this.results = document.getElementById('results');
        this.error = document.getElementById('error');
        this.noResults = document.getElementById('noResults');
        this.searchBtn = document.getElementById('searchBtn');
        
        // Map variables
        this.searchMap = null;
        this.resultsMap = null;
        this.currentRadius = null;
        this.currentCenter = null;
        this.mapMode = 'radius'; // 'radius' or 'neighborhood'
        
        this.init();
    }
    
    init() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.setupSliders();
        this.setupMap();
        this.setupMapControls();
        this.setupExampleQueries();
    }
    
    setupMap() {
        // Wait for DOM to be ready
        setTimeout(() => {
            try {
                // Initialize search map
                this.searchMap = L.map('searchMap').setView([37.7749, -122.4194], 12);
                
                // Add simpler, cleaner map tiles
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap',
                    maxZoom: 18,
                    minZoom: 10
                }).addTo(this.searchMap);
                

                
                // Set initial center and radius
                this.currentCenter = [37.7749, -122.4194];
                this.currentRadius = 2.0;
                this.drawSearchRadius();
                
                // Update location display
                this.updateLocationDisplay();
                
                // Initialize drawing variables
                this.drawnShapes = [];
                
                console.log('✅ Map initialized successfully');
            } catch (error) {
                console.error('❌ Map initialization failed:', error);
            }
        }, 100);
    }
    

    
    setupMapControls() {
        const drawPolygonBtn = document.getElementById('drawPolygon');
        const likeAreaBtn = document.getElementById('likeArea');
        const loveAreaBtn = document.getElementById('loveArea');
        
        // Initialize drawing variables
        this.drawingMode = 'polygon'; // 'polygon', 'like', 'love'
        this.drawnShapes = [];
        this.polygonPoints = [];
        this.currentPolygon = null;
        
        drawPolygonBtn.addEventListener('click', () => {
            this.startPolygonDrawing();
        });
        
        likeAreaBtn.addEventListener('click', () => {
            // Draw like shape at current map center
            const center = this.searchMap.getCenter();
            this.drawShape(center, 'like');
        });
        
        loveAreaBtn.addEventListener('click', () => {
            // Draw love shape at current map center
            const center = this.searchMap.getCenter();
            this.drawShape(center, 'love');
        });
        
        // Map click handlers for polygon drawing
        this.searchMap.on('click', (e) => {
            if (this.drawingMode === 'polygon') {
                this.addPolygonPoint(e.latlng);
            }
        });
        
        // Double-click to finish polygon
        this.searchMap.on('dblclick', (e) => {
            if (this.drawingMode === 'polygon' && this.polygonPoints.length >= 3) {
                this.finishPolygon();
            }
        });
    }
    
    startPolygonDrawing() {
        console.log('🎨 Starting polygon drawing');
        this.drawingMode = 'polygon';
        this.polygonPoints = [];
        this.currentPolygon = null;
        
        // Clear any existing polygon
        if (this.searchPolygon) {
            this.searchMap.removeLayer(this.searchPolygon);
        }
        
        // Update button state
        this.updateMapButtons();
        
        // Change cursor
        this.searchMap.getContainer().style.cursor = 'crosshair';
        
        // Show instructions
        this.showPolygonInstructions();
    }
    
    addPolygonPoint(latlng) {
        console.log('📍 Adding polygon point:', latlng);
        this.polygonPoints.push(latlng);
        
        // Add marker for the point
        const marker = L.marker(latlng, {
            icon: L.divIcon({
                className: 'polygon-point',
                html: `<div style="background: #667eea; color: white; width: 12px; height: 12px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 8px; font-weight: bold; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);">${this.polygonPoints.length}</div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6]
            })
        }).addTo(this.searchMap);
        
        // Update polygon if we have enough points
        if (this.polygonPoints.length >= 3) {
            this.updatePolygon();
        }
        
        console.log(`✅ Added point ${this.polygonPoints.length}`);
    }
    
    updatePolygon() {
        // Remove existing polygon
        if (this.currentPolygon) {
            this.searchMap.removeLayer(this.currentPolygon);
        }
        
        // Create new polygon
        this.currentPolygon = L.polygon(this.polygonPoints, {
            color: '#667eea',
            fillColor: '#667eea',
            fillOpacity: 0.3,
            weight: 2
        }).addTo(this.searchMap);
        
        console.log('🔄 Updated polygon with', this.polygonPoints.length, 'points');
    }
    
    finishPolygon() {
        if (this.polygonPoints.length < 3) {
            console.log('❌ Need at least 3 points for polygon');
            return;
        }
        
        console.log('✅ Finished polygon with', this.polygonPoints.length, 'points');
        
        // Store the search polygon
        this.searchPolygon = this.currentPolygon;
        
        // Calculate center and radius for search
        const bounds = this.currentPolygon.getBounds();
        const center = bounds.getCenter();
        const radius = this.calculatePolygonRadius(bounds);
        
        // Update search parameters
        this.currentCenter = [center.lat, center.lng];
        this.currentRadius = radius;
        this.updateLocationDisplay();
        
        // Update form
        document.getElementById('center').value = `${center.lat.toFixed(4)}, ${center.lng.toFixed(4)}`;
        document.getElementById('radius').value = radius.toFixed(1);
        
        // Switch back to normal mode
        this.drawingMode = 'normal';
        this.searchMap.getContainer().style.cursor = 'default';
        this.updateMapButtons();
        
        // Hide instructions
        this.hidePolygonInstructions();
        
        console.log('🎯 Search area set to polygon center:', center, 'radius:', radius);
    }
    
    calculatePolygonRadius(bounds) {
        const center = bounds.getCenter();
        const corner = bounds.getNorthEast();
        const distance = this.searchMap.distance(center, corner);
        return Math.max(0.5, Math.min(5.0, distance / 1609.34)); // Convert meters to miles, clamp to 0.5-5.0
    }
    
    showPolygonInstructions() {
        // Create instruction overlay
        const instructions = document.createElement('div');
        instructions.id = 'polygon-instructions';
        instructions.innerHTML = `
            <div style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: #667eea; color: white; padding: 12px 20px; border-radius: 25px; font-weight: 600; z-index: 10000; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                🎨 Click to add points • Double-click to finish
            </div>
        `;
        document.body.appendChild(instructions);
    }
    
    hidePolygonInstructions() {
        const instructions = document.getElementById('polygon-instructions');
        if (instructions) {
            instructions.remove();
        }
    }
    
    setMapMode(mode) {
        this.drawingMode = mode;
        
        if (mode === 'radius') {
            this.searchMap.getContainer().style.cursor = 'crosshair';
            console.log('🎯 Switched to radius mode - click to set center');
        } else if (mode === 'neighborhood') {
            this.searchMap.getContainer().style.cursor = 'crosshair';
            console.log('🏘️ Switched to neighborhood mode - click to select area');
        } else {
            this.searchMap.getContainer().style.cursor = 'default';
            console.log('🖱️ Switched to default mode');
        }
    }
    
    updateMapButtons() {
        const drawPolygonBtn = document.getElementById('drawPolygon');
        const likeAreaBtn = document.getElementById('likeArea');
        const loveAreaBtn = document.getElementById('loveArea');
        
        // Remove active class from all buttons
        [drawPolygonBtn, likeAreaBtn, loveAreaBtn].forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Add active class to current mode
        if (this.drawingMode === 'polygon') {
            drawPolygonBtn.classList.add('active');
        } else if (this.drawingMode === 'like') {
            likeAreaBtn.classList.add('active');
        } else if (this.drawingMode === 'love') {
            loveAreaBtn.classList.add('active');
        }
        
        console.log('🔘 Updated button states for mode:', this.drawingMode);
    }
    
    setSearchCenter(latlng) {
        this.currentCenter = [latlng.lat, latlng.lng];
        this.drawSearchRadius();
        this.updateLocationDisplay();
        
        // Update form center field
        document.getElementById('center').value = `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`;
    }
    
    drawSearchRadius() {
        // Remove existing radius
        if (this.currentRadius) {
            this.searchMap.eachLayer((layer) => {
                if (layer._radius) {
                    this.searchMap.removeLayer(layer);
                }
            });
        }
        
        // Draw new radius
        this.currentRadius = L.circle(this.currentCenter, {
            color: '#667eea',
            fillColor: '#667eea',
            fillOpacity: 0.2,
            weight: 2,
            radius: this.currentRadius * 1609.34 // Convert miles to meters
        }).addTo(this.searchMap);
        
        this.currentRadius._radius = true;
        
        // Add center marker
        L.marker(this.currentCenter, {
            icon: L.divIcon({
                className: 'search-center-marker',
                html: '<div style="background: #667eea; color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;">📍</div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        }).addTo(this.searchMap);
    }
    

    
    updateLocationDisplay() {
        const locationSpan = document.getElementById('currentLocation');
        const radiusSpan = document.getElementById('searchRadius');
        
        // Get neighborhood name
        const neighborhood = this.getNeighborhoodName(this.currentCenter);
        locationSpan.textContent = neighborhood || 'Custom Location';
        radiusSpan.textContent = `${this.currentRadius.toFixed(1)} miles`;
    }
    
    getNeighborhoodName(latlng) {
        // Simple coordinate-based neighborhood detection
        const neighborhoods = {
            'Mission District': [[37.75, -122.42], [37.77, -122.41]],
            'SOMA': [[37.77, -122.42], [37.78, -122.40]],
            'Financial District': [[37.79, -122.40], [37.80, -122.39]],
            'Castro': [[37.76, -122.44], [37.77, -122.43]],
            'Noe Valley': [[37.75, -122.44], [37.76, -122.43]],
            'Bernal Heights': [[37.74, -122.42], [37.75, -122.41]],
            'Potrero Hill': [[37.75, -122.41], [37.76, -122.40]],
            'Hayes Valley': [[37.77, -122.43], [37.78, -122.42]],
            'Marina': [[37.80, -122.44], [37.81, -122.43]],
            'Russian Hill': [[37.80, -122.42], [37.81, -122.41]]
        };
        
        for (const [name, bounds] of Object.entries(neighborhoods)) {
            if (latlng[0] >= bounds[0][0] && latlng[0] <= bounds[1][0] &&
                latlng[1] >= bounds[0][1] && latlng[1] <= bounds[1][1]) {
                return name;
            }
        }
        
        return null;
    }
    
    setupSliders() {
        // Price sliders
        const minPriceSlider = document.getElementById('min_price');
        const maxPriceSlider = document.getElementById('max_price');
        const minPriceDisplay = document.getElementById('min_price_display');
        const maxPriceDisplay = document.getElementById('max_price_display');
        
        // Square footage sliders
        const minSqftSlider = document.getElementById('min_sqft');
        const maxSqftSlider = document.getElementById('max_sqft');
        const minSqftDisplay = document.getElementById('min_sqft_display');
        const maxSqftDisplay = document.getElementById('max_sqft_display');
        
        // Radius slider
        const radiusSlider = document.getElementById('radius');
        const radiusDisplay = document.getElementById('radius_display');
        
        // Price slider logic - FIXED
        minPriceSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            minPriceDisplay.textContent = this.formatPrice(value);
            
            // Ensure max price is always >= min price
            if (parseInt(maxPriceSlider.value) < value) {
                maxPriceSlider.value = value;
                maxPriceDisplay.textContent = this.formatPrice(value);
            }
        });
        
        maxPriceSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            maxPriceDisplay.textContent = this.formatPrice(value);
            
            // Ensure min price is always <= max price
            if (parseInt(minPriceSlider.value) > value) {
                minPriceSlider.value = value;
                minPriceDisplay.textContent = this.formatPrice(value);
            }
        });
        
        // Square footage slider logic - FIXED
        minSqftSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            minSqftDisplay.textContent = this.formatSqft(value);
            
            // Ensure max sqft is always >= min sqft
            if (parseInt(maxSqftSlider.value) < value) {
                maxSqftSlider.value = value;
                maxSqftDisplay.textContent = this.formatSqft(value);
            }
        });
        
        maxSqftSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            maxSqftDisplay.textContent = this.formatSqft(value);
            
            // Ensure min sqft is always <= max sqft
            if (parseInt(minSqftSlider.value) > value) {
                minSqftSlider.value = value;
                minSqftDisplay.textContent = this.formatSqft(value);
            }
        });
        
        // Radius slider
        radiusSlider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this.currentRadius = value;
            this.drawSearchRadius();
            radiusDisplay.textContent = `${value.toFixed(1)} miles`;
            this.updateLocationDisplay();
        });
        
        // Initialize display values
        minPriceDisplay.textContent = this.formatPrice(parseInt(minPriceSlider.value));
        maxPriceDisplay.textContent = this.formatPrice(parseInt(maxPriceSlider.value));
        minSqftDisplay.textContent = this.formatSqft(parseInt(minSqftSlider.value));
        maxSqftDisplay.textContent = this.formatSqft(parseInt(maxSqftSlider.value));
        radiusDisplay.textContent = `${parseFloat(radiusSlider.value).toFixed(1)} miles`;
    }
    
    formatPrice(price) {
        if (price >= 1000000) {
            return `$${(price / 1000000).toFixed(1)}M`;
        } else if (price >= 1000) {
            return `$${(price / 1000).toFixed(0)}K`;
        } else {
            return `$${price.toLocaleString()}`;
        }
    }
    
    formatSqft(sqft) {
        return `${sqft.toLocaleString()} sqft`;
    }
    
    setupExampleQueries() {
        const queryTextarea = document.getElementById('query');
        const examples = [
            "no one above me, NOT a fixer-upper",
            "high ceilings, natural light, modern kitchen",
            "quiet neighborhood, outdoor space, parking",
            "move-in ready, city view, not too residential",
            "not edwardian, not super old, safe area like Cole Valley"
        ];
        
        // Add placeholder rotation
        let exampleIndex = 0;
        setInterval(() => {
            if (!queryTextarea.value && document.activeElement !== queryTextarea) {
                queryTextarea.placeholder = examples[exampleIndex];
                exampleIndex = (exampleIndex + 1) % examples.length;
            }
        }, 3000);
    }
    
    async handleSubmit(e) {
        e.preventDefault();
        
        // Hide previous results
        this.hideAllSections();
        
        // Show loading
        this.showLoading();
        
        try {
            // Get form data
            const formData = new FormData(this.form);
            const searchData = {
                query: formData.get('query'),
                min_price: parseInt(formData.get('min_price')),
                max_price: parseInt(formData.get('max_price')),
                min_sqft: parseInt(formData.get('min_sqft')),
                max_sqft: parseInt(formData.get('max_sqft')),
                center: formData.get('center'),
                radius: parseFloat(formData.get('radius'))
            };
            
            // Make API request
            const response = await fetch('/api/search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(searchData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.displayResults(data);
            } else {
                this.showError(data.error || 'Search failed');
            }
            
        } catch (error) {
            console.error('Search error:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoading();
        }
    }
    
    displayResults(data) {
        this.hideAllSections();
        
        if (!data.properties || data.properties.length === 0) {
            this.showNoResults();
            return;
        }
        
        // Show results section
        this.results.classList.remove('hidden');
        
        // Display summary
        this.displaySummary(data.summary, data.query);
        
        // Display semantic query info
        this.displaySemanticQuery(data.query, data.interpreted_filters);
        
        // Display properties on map
        this.displayPropertiesMap(data.properties);
        
        // Display properties grid
        this.displayProperties(data.properties);
    }
    
    displayPropertiesMap(properties) {
        const resultsMapDiv = document.getElementById('resultsMap');
        const propertiesMapDiv = document.getElementById('propertiesMap');
        
        resultsMapDiv.classList.remove('hidden');
        
        // Initialize results map
        if (this.resultsMap) {
            this.resultsMap.remove();
        }
        
        this.resultsMap = L.map('propertiesMap').setView([37.7749, -122.4194], 12);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(this.resultsMap);
        
        // Add properties as markers
        properties.forEach((property, index) => {
            if (property.latitude && property.longitude) {
                const marker = L.marker([property.latitude, property.longitude], {
                    icon: L.divIcon({
                        className: 'property-marker',
                        html: `<div style="background: ${property.semantic_score > 0 ? '#28a745' : '#667eea'}; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${index + 1}</div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(this.resultsMap);
                
                // Add popup
                const popupContent = `
                    <div class="property-popup">
                        <h4>${property.address}</h4>
                        <div class="price">$${this.formatNumber(property.price)}</div>
                        <div class="details">${property.beds || 'N/A'} beds, ${property.baths || 'N/A'} baths</div>
                        <div class="details">${this.formatNumber(property.sqft)} sqft</div>
                        ${property.semantic_score > 0 ? `<div class="semantic-score">Score: ${property.semantic_score.toFixed(2)}</div>` : ''}
                    </div>
                `;
                
                marker.bindPopup(popupContent);
            }
        });
        
        // Fit map to show all properties
        if (properties.length > 0) {
            const group = new L.featureGroup(properties.map(p => 
                L.marker([p.latitude, p.longitude])
            ).filter(m => m.getLatLng().lat !== 0));
            
            if (group.getLayers().length > 0) {
                this.resultsMap.fitBounds(group.getBounds().pad(0.1));
            }
        }
    }
    
    displaySummary(summary, query) {
        const summaryContainer = document.getElementById('resultsSummary');
        
        summaryContainer.innerHTML = `
            <div class="summary-item">
                <div class="label">Properties Found</div>
                <div class="value">${summary.total_properties}</div>
            </div>
            <div class="summary-item">
                <div class="label">Semantic Matches</div>
                <div class="value">${summary.semantic_matches || 0}</div>
            </div>
            <div class="summary-item">
                <div class="label">Price Range</div>
                <div class="value">$${this.formatNumber(summary.min_price)} - $${this.formatNumber(summary.max_price)}</div>
            </div>
            <div class="summary-item">
                <div class="label">Avg Price</div>
                <div class="value">$${this.formatNumber(summary.avg_price)}</div>
            </div>
        `;
    }
    
    displaySemanticQuery(query, interpretedFilters) {
        const semanticQueryDiv = document.getElementById('semanticQuery');
        const queryTextDiv = document.getElementById('queryText');
        const interpretedFiltersDiv = document.getElementById('interpretedFilters');
        
        if (!query) return;
        
        semanticQueryDiv.classList.remove('hidden');
        queryTextDiv.textContent = `"${query}"`;
        
        // Display interpreted filters
        interpretedFiltersDiv.innerHTML = '';
        
        const filterCategories = [
            { key: 'home_types', label: 'Home Types', color: '#667eea' },
            { key: 'preferences', label: 'Preferences', color: '#28a745' },
            { key: 'exclusions', label: 'Exclusions', color: '#dc3545' },
            { key: 'neighborhood_preferences', label: 'Preferred Areas', color: '#17a2b8' },
            { key: 'neighborhood_exclusions', label: 'Areas to Avoid', color: '#ffc107' }
        ];
        
        filterCategories.forEach(category => {
            const filters = interpretedFilters[category.key];
            if (filters && filters.length > 0) {
                const categoryDiv = document.createElement('div');
                categoryDiv.style.marginBottom = '10px';
                
                const label = document.createElement('strong');
                label.textContent = `${category.label}: `;
                label.style.color = category.color;
                categoryDiv.appendChild(label);
                
                filters.forEach(filter => {
                    const tag = document.createElement('span');
                    tag.className = 'filter-tag';
                    tag.textContent = filter;
                    tag.style.backgroundColor = category.color + '20';
                    tag.style.color = category.color;
                    categoryDiv.appendChild(tag);
                });
                
                interpretedFiltersDiv.appendChild(categoryDiv);
            }
        });
    }
    
    displayProperties(properties) {
        const grid = document.getElementById('propertiesGrid');
        
        grid.innerHTML = properties.map(property => `
            <div class="property-card">
                <img src="${property.image_url || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="350" height="200" viewBox="0 0 350 200"><rect width="350" height="200" fill="%23f0f0f0"/><text x="175" y="100" font-family="Arial" font-size="16" text-anchor="middle" fill="%23999">No Image</text></svg>'}" 
                     alt="Property photo" class="property-image" 
                     onerror="this.src='data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\" width=\\"350\\" height=\\"200\\" viewBox=\\"0 0 350 200\\"><rect width=\\"350\\" height=\\"200\\" fill=\\"%23f0f0f0\\"/><text x=\\"175\\" y=\\"100\\" font-family=\\"Arial\\" font-size=\\"16\\" text-anchor=\\"middle\\" fill=\\"%23999\\">No Image</text></svg>'">
                
                <div class="property-content">
                    <div class="property-address">${property.address}</div>
                    
                    <div class="property-price">$${this.formatNumber(property.price)}</div>
                    
                    ${property.semantic_score > 0 ? `<div class="semantic-score">Semantic Score: ${property.semantic_score.toFixed(2)}</div>` : ''}
                    
                    <div class="property-details">
                        <div class="property-detail">
                            <i class="fas fa-bed"></i>
                            ${property.beds || 'N/A'} beds
                        </div>
                        <div class="property-detail">
                            <i class="fas fa-bath"></i>
                            ${property.baths || 'N/A'} baths
                        </div>
                        <div class="property-detail">
                            <i class="fas fa-home"></i>
                            ${this.formatNumber(property.sqft)} sqft
                        </div>
                        <div class="property-detail">
                            <i class="fas fa-tag"></i>
                            $${this.formatNumber(property.price_per_sqft)}/sqft
                        </div>
                    </div>
                    
                    <div class="property-details">
                        <div class="property-detail">
                            <i class="fas fa-building"></i>
                            ${property.home_type}
                        </div>
                        <div class="property-detail">
                            <i class="fas fa-calendar"></i>
                            ${property.year_built || 'Unknown'} built
                        </div>
                    </div>
                    
                    ${property.semantic_matches && property.semantic_matches.length > 0 ? `
                        <div class="semantic-matches">
                            ${property.semantic_matches.map(match => `<span class="semantic-match">${match}</span>`).join('')}
                        </div>
                    ` : ''}
                    
                    <div class="property-actions">
                        <a href="${property.url}" target="_blank" class="view-btn">
                            <i class="fas fa-external-link-alt"></i> View on Zillow
                        </a>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    showLoading() {
        this.loading.classList.remove('hidden');
        this.searchBtn.disabled = true;
        this.searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
    }
    
    hideLoading() {
        this.loading.classList.add('hidden');
        this.searchBtn.disabled = false;
        this.searchBtn.innerHTML = '<i class="fas fa-search"></i> Search Properties';
    }
    
    showError(message) {
        this.hideAllSections();
        this.error.classList.remove('hidden');
        document.getElementById('errorMessage').textContent = message;
    }
    
    showNoResults() {
        this.hideAllSections();
        this.noResults.classList.remove('hidden');
    }
    
    hideAllSections() {
        this.results.classList.add('hidden');
        this.error.classList.add('hidden');
        this.noResults.classList.add('hidden');
    }
    
    formatNumber(num) {
        if (!num) return 'N/A';
        return new Intl.NumberFormat().format(Math.round(num));
    }

    getNeighborhoodAtPoint(latlng) {
        const neighborhoods = {
            'Mission District': {
                bounds: [[37.75, -122.42], [37.77, -122.41]],
                center: [37.76, -122.415]
            },
            'SOMA': {
                bounds: [[37.77, -122.42], [37.78, -122.40]],
                center: [37.775, -122.41]
            },
            'Financial District': {
                bounds: [[37.79, -122.40], [37.80, -122.39]],
                center: [37.795, -122.395]
            },
            'Castro': {
                bounds: [[37.76, -122.44], [37.77, -122.43]],
                center: [37.765, -122.435]
            },
            'Noe Valley': {
                bounds: [[37.75, -122.44], [37.76, -122.43]],
                center: [37.755, -122.435]
            },
            'Bernal Heights': {
                bounds: [[37.74, -122.42], [37.75, -122.41]],
                center: [37.745, -122.415]
            },
            'Potrero Hill': {
                bounds: [[37.75, -122.41], [37.76, -122.40]],
                center: [37.755, -122.405]
            },
            'Hayes Valley': {
                bounds: [[37.77, -122.43], [37.78, -122.42]],
                center: [37.775, -122.425]
            },
            'Marina': {
                bounds: [[37.80, -122.44], [37.81, -122.43]],
                center: [37.805, -122.435]
            },
            'Russian Hill': {
                bounds: [[37.80, -122.42], [37.81, -122.41]],
                center: [37.805, -122.415]
            }
        };
        
        for (const [name, config] of Object.entries(neighborhoods)) {
            if (latlng.lat >= config.bounds[0][0] && latlng.lat <= config.bounds[1][0] &&
                latlng.lng >= config.bounds[0][1] && latlng.lng <= config.bounds[1][1]) {
                return { name, center: config.center };
            }
        }
        
        return null;
    }
    
    selectNeighborhood(neighborhood) {
        // Set the search center to the neighborhood center
        this.currentCenter = neighborhood.center;
        this.drawSearchRadius();
        this.updateLocationDisplay();
        
        // Update form center field
        document.getElementById('center').value = neighborhood.name;
        
        // Show feedback
        this.showNeighborhoodFeedback(neighborhood.name, 'selected');
    }
    
    likeCurrentArea() {
        const neighborhood = this.getNeighborhoodName(this.currentCenter);
        if (neighborhood) {
            this.showNeighborhoodFeedback(neighborhood, 'liked');
            // Store liked area in localStorage for future reference
            this.storeLikedArea(neighborhood, 'like');
        } else {
            this.showNeighborhoodFeedback('Custom Location', 'liked');
        }
    }
    
    loveCurrentArea() {
        const neighborhood = this.getNeighborhoodName(this.currentCenter);
        if (neighborhood) {
            this.showNeighborhoodFeedback(neighborhood, 'loved');
            // Store loved area in localStorage for future reference
            this.storeLikedArea(neighborhood, 'love');
        } else {
            this.showNeighborhoodFeedback('Custom Location', 'loved');
        }
    }
    
    storeLikedArea(area, type) {
        const likedAreas = JSON.parse(localStorage.getItem('likedAreas') || '[]');
        const existingIndex = likedAreas.findIndex(item => item.area === area);
        
        if (existingIndex >= 0) {
            likedAreas[existingIndex].type = type;
            likedAreas[existingIndex].timestamp = Date.now();
        } else {
            likedAreas.push({
                area: area,
                type: type,
                timestamp: Date.now()
            });
        }
        
        localStorage.setItem('likedAreas', JSON.stringify(likedAreas));
    }
    
    showNeighborhoodFeedback(area, action) {
        // Create temporary feedback element
        const feedback = document.createElement('div');
        feedback.className = 'neighborhood-feedback';
        feedback.innerHTML = `
            <i class="fas fa-${action === 'liked' ? 'heart' : action === 'loved' ? 'heart' : 'check-circle'}"></i>
            ${action === 'selected' ? 'Selected' : action === 'liked' ? 'Liked' : 'Loved'} ${area}!
        `;
        
        // Style the feedback
        feedback.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${action === 'loved' ? '#e83e8c' : action === 'liked' ? '#dc3545' : '#28a745'};
            color: white;
            padding: 12px 20px;
            border-radius: 25px;
            font-weight: 600;
            z-index: 10000;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            animation: slideInRight 0.3s ease-out;
        `;
        
        document.body.appendChild(feedback);
        
        // Remove after 3 seconds
        setTimeout(() => {
            feedback.style.animation = 'slideOutRight 0.3s ease-in';
            setTimeout(() => {
                if (feedback.parentNode) {
                    feedback.parentNode.removeChild(feedback);
                }
            }, 300);
        }, 3000);
    }

    drawShape(latlng, type) {
        // Create a circle shape at the clicked location
        const shape = L.circle(latlng, {
            color: type === 'love' ? '#e83e8c' : '#dc3545',
            fillColor: type === 'love' ? '#e83e8c' : '#dc3545',
            fillOpacity: 0.3,
            weight: 2,
            radius: 200 // 200 meters radius
        }).addTo(this.searchMap);
        
        // Add a heart icon in the center
        const heartIcon = L.marker(latlng, {
            icon: L.divIcon({
                className: 'heart-marker',
                html: `<div style="background: ${type === 'love' ? '#e83e8c' : '#dc3545'}; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">❤️</div>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12]
            })
        }).addTo(this.searchMap);
        
        // Store the shape for later removal if needed
        this.drawnShapes.push({ shape, heartIcon, type, latlng });
        
        // Show feedback
        const area = this.getNeighborhoodName([latlng.lat, latlng.lng]) || 'Custom Location';
        this.showNeighborhoodFeedback(area, type === 'love' ? 'loved' : 'liked');
        
        // Store in localStorage
        this.storeLikedArea(area, type);
        
        console.log(`✅ Drew ${type} shape at:`, latlng);
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SemanticHouseSearch();
});

// Add some helpful keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const form = document.getElementById('searchForm');
        if (form) {
            form.dispatchEvent(new Event('submit'));
        }
    }
});
