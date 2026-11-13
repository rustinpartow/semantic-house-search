/**
 * Map Controls Component for handling map interaction buttons
 */
class MapControls {
  constructor(mapService, eventBus) {
    this.mapService = mapService;
    this.eventBus = eventBus;

    // State
    this.isDrawing = false;
    this.currentPolygon = null;
    this.selectedArea = null;
    this.userPreferences = new Map(); // Store user's area preferences

    // DOM elements
    this.drawButton = document.getElementById('drawPolygon');
    this.likeButton = document.getElementById('likeArea');
    this.loveButton = document.getElementById('loveArea');

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.updateButtonStates();
    console.log('MapControls initialized');
  }

  setupEventListeners() {
    // Draw polygon button
    if (this.drawButton) {
      this.drawButton.addEventListener('click', () => {
        this.toggleDrawMode();
      });
    }

    // Like area button
    if (this.likeButton) {
      this.likeButton.addEventListener('click', () => {
        this.handleLikeArea();
      });
    }

    // Love area button
    if (this.loveButton) {
      this.loveButton.addEventListener('click', () => {
        this.handleLoveArea();
      });
    }

    // Listen for map events
    this.eventBus.on('map:areaSelected', (area) => {
      this.handleAreaSelected(area);
    });

    this.eventBus.on('search:success', (results) => {
      this.handleSearchResults(results);
    });
  }

  toggleDrawMode() {
    if (!this.mapService.getMap('searchMap')) {
      console.warn('Search map not available for drawing');
      return;
    }

    if (this.isDrawing) {
      this.stopDrawing();
    } else {
      this.startDrawing();
    }
  }

  startDrawing() {
    const map = this.mapService.getMap('searchMap');
    if (!map) return;

    this.isDrawing = true;
    this.drawButton.classList.add('active');
    this.drawButton.innerHTML = '<i class="fas fa-stop"></i> Stop Drawing';

    // Enable drawing mode on the map
    map.getContainer().style.cursor = 'crosshair';

    // Clear any existing polygon
    if (this.currentPolygon) {
      map.removeLayer(this.currentPolygon);
      this.currentPolygon = null;
    }

    // Create drawing interaction
    this.setupDrawingHandlers(map);

    // Show instruction
    this.showDrawingInstruction('Click on the map to start drawing your search area');
  }

  stopDrawing() {
    const map = this.mapService.getMap('searchMap');
    if (!map) return;

    this.isDrawing = false;
    this.drawButton.classList.remove('active');
    this.drawButton.innerHTML = '<i class="fas fa-draw-polygon"></i> Draw Area';

    // Reset cursor
    map.getContainer().style.cursor = '';

    // Remove drawing handlers
    this.removeDrawingHandlers(map);

    // Hide instruction
    this.hideDrawingInstruction();

    // If we have a completed polygon, emit area selected event
    if (this.currentPolygon && this.currentPolygon.getLatLngs().length > 2) {
      const bounds = this.currentPolygon.getBounds();
      const area = {
        type: 'polygon',
        bounds: bounds,
        polygon: this.currentPolygon,
        center: bounds.getCenter(),
        coordinates: this.currentPolygon.getLatLngs()[0]
      };

      this.selectedArea = area;
      this.eventBus.emit('map:areaSelected', area);
      this.updateButtonStates();
    }
  }

  setupDrawingHandlers(map) {
    // Simple polygon drawing - click to add points, double-click to finish
    this.drawingPoints = [];
    this.tempPolygon = null;

    this.mapClickHandler = (e) => {
      this.drawingPoints.push(e.latlng);

      if (this.drawingPoints.length === 1) {
        // First point - start polygon
        this.tempPolygon = L.polygon([this.drawingPoints], {
          color: '#ff6b35',
          fillColor: '#ff6b35',
          fillOpacity: 0.2,
          weight: 2
        }).addTo(map);
        this.showDrawingInstruction('Continue clicking to add points. Double-click to finish.');
      } else {
        // Update existing polygon
        this.tempPolygon.setLatLngs([this.drawingPoints]);
      }
    };

    this.mapDblClickHandler = (e) => {
      if (this.drawingPoints.length >= 3) {
        // Finish drawing
        this.currentPolygon = this.tempPolygon;
        this.tempPolygon = null;
        this.stopDrawing();
      }
    };

    map.on('click', this.mapClickHandler);
    map.on('dblclick', this.mapDblClickHandler);
  }

  removeDrawingHandlers(map) {
    if (this.mapClickHandler) {
      map.off('click', this.mapClickHandler);
      this.mapClickHandler = null;
    }

    if (this.mapDblClickHandler) {
      map.off('dblclick', this.mapDblClickHandler);
      this.mapDblClickHandler = null;
    }

    // Clean up temp polygon
    if (this.tempPolygon) {
      map.removeLayer(this.tempPolygon);
      this.tempPolygon = null;
    }

    this.drawingPoints = [];
  }

  handleLikeArea() {
    if (!this.selectedArea) {
      this.showMessage('Please draw or select an area first', 'warning');
      return;
    }

    const areaId = this.getAreaId(this.selectedArea);
    const currentPreference = this.userPreferences.get(areaId);

    if (currentPreference === 'like') {
      // Remove like
      this.userPreferences.delete(areaId);
      this.likeButton.classList.remove('active');
      this.showMessage('Removed like from area', 'info');
    } else {
      // Add like (remove love if it exists)
      this.userPreferences.set(areaId, 'like');
      this.likeButton.classList.add('active');
      this.loveButton.classList.remove('active');
      this.showMessage('Liked this area! We\'ll prioritize similar locations.', 'success');
    }

    // Update search preferences
    this.updateSearchPreferences();
    this.updateButtonStates();
  }

  handleLoveArea() {
    if (!this.selectedArea) {
      this.showMessage('Please draw or select an area first', 'warning');
      return;
    }

    const areaId = this.getAreaId(this.selectedArea);
    const currentPreference = this.userPreferences.get(areaId);

    if (currentPreference === 'love') {
      // Remove love
      this.userPreferences.delete(areaId);
      this.loveButton.classList.remove('active');
      this.showMessage('Removed love from area', 'info');
    } else {
      // Add love (remove like if it exists)
      this.userPreferences.set(areaId, 'love');
      this.loveButton.classList.add('active');
      this.likeButton.classList.remove('active');
      this.showMessage('Loved this area! We\'ll heavily prioritize similar locations.', 'success');
    }

    // Update search preferences
    this.updateSearchPreferences();
    this.updateButtonStates();
  }

  handleAreaSelected(area) {
    this.selectedArea = area;
    this.updateButtonStates();

    // Check if this area has existing preferences
    const areaId = this.getAreaId(area);
    const preference = this.userPreferences.get(areaId);

    if (preference === 'like') {
      this.likeButton.classList.add('active');
      this.loveButton.classList.remove('active');
    } else if (preference === 'love') {
      this.loveButton.classList.add('active');
      this.likeButton.classList.remove('active');
    } else {
      this.likeButton.classList.remove('active');
      this.loveButton.classList.remove('active');
    }
  }

  handleSearchResults(results) {
    // Update UI based on how well the results match user preferences
    if (this.userPreferences.size > 0 && results.properties) {
      this.applyPreferenceScoring(results.properties);
    }
  }

  applyPreferenceScoring(properties) {
    // Simple implementation - boost scores for properties in liked/loved areas
    properties.forEach(property => {
      if (property.latitude && property.longitude) {
        const point = L.latLng(property.latitude, property.longitude);
        let preferenceBoost = 0;

        this.userPreferences.forEach((preference, areaId) => {
          // Check if property falls within any preferred areas
          const area = this.getAreaFromId(areaId);
          if (area && this.isPointInArea(point, area)) {
            preferenceBoost += preference === 'love' ? 0.3 : 0.15;
          }
        });

        // Apply preference boost to semantic score
        if (preferenceBoost > 0) {
          property.semantic_score = Math.min(1.0,
            (property.semantic_score || 0.5) + preferenceBoost
          );
          property.preference_boosted = true;
        }
      }
    });
  }

  isPointInArea(point, area) {
    if (area.type === 'polygon' && area.polygon) {
      // Use Leaflet's polygon contains method
      return area.polygon.getBounds().contains(point);
    }
    return false;
  }

  getAreaId(area) {
    // Create a simple ID based on area bounds
    const bounds = area.bounds;
    return `${bounds.getNorth().toFixed(4)}_${bounds.getSouth().toFixed(4)}_${bounds.getEast().toFixed(4)}_${bounds.getWest().toFixed(4)}`;
  }

  getAreaFromId(areaId) {
    // For now, return the current selected area if IDs match
    // In a more complete implementation, you'd store area objects
    if (this.selectedArea && this.getAreaId(this.selectedArea) === areaId) {
      return this.selectedArea;
    }
    return null;
  }

  updateSearchPreferences() {
    // Emit event with user preferences for search optimization
    this.eventBus.emit('preferences:updated', {
      areas: Array.from(this.userPreferences.entries()).map(([areaId, preference]) => ({
        areaId,
        preference,
        area: this.getAreaFromId(areaId)
      }))
    });
  }

  updateButtonStates() {
    // Enable/disable buttons based on current state
    const hasSelectedArea = !!this.selectedArea;

    if (this.likeButton) {
      this.likeButton.disabled = !hasSelectedArea;
      this.likeButton.title = hasSelectedArea ?
        'Like this area to prioritize similar locations' :
        'Draw an area first to like it';
    }

    if (this.loveButton) {
      this.loveButton.disabled = !hasSelectedArea;
      this.loveButton.title = hasSelectedArea ?
        'Love this area to heavily prioritize similar locations' :
        'Draw an area first to love it';
    }

    if (this.drawButton) {
      this.drawButton.disabled = false;
      this.drawButton.title = this.isDrawing ?
        'Stop drawing and finish current area' :
        'Click to start drawing a search area on the map';
    }
  }

  showDrawingInstruction(message) {
    // Create or update instruction overlay
    let instruction = document.getElementById('drawing-instruction');
    if (!instruction) {
      instruction = document.createElement('div');
      instruction.id = 'drawing-instruction';
      instruction.className = 'drawing-instruction';
      document.body.appendChild(instruction);
    }
    instruction.textContent = message;
    instruction.style.display = 'block';
  }

  hideDrawingInstruction() {
    const instruction = document.getElementById('drawing-instruction');
    if (instruction) {
      instruction.style.display = 'none';
    }
  }

  showMessage(message, type = 'info') {
    // Create temporary message element
    const messageEl = document.createElement('div');
    messageEl.className = `map-message ${type}`;
    messageEl.textContent = message;

    // Style the message
    Object.assign(messageEl.style, {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '10px 15px',
      borderRadius: '5px',
      zIndex: '1000',
      fontWeight: 'bold',
      maxWidth: '300px'
    });

    // Set colors based on type
    switch (type) {
      case 'success':
        messageEl.style.backgroundColor = '#d4edda';
        messageEl.style.color = '#155724';
        messageEl.style.border = '1px solid #c3e6cb';
        break;
      case 'warning':
        messageEl.style.backgroundColor = '#fff3cd';
        messageEl.style.color = '#856404';
        messageEl.style.border = '1px solid #ffeaa7';
        break;
      case 'info':
      default:
        messageEl.style.backgroundColor = '#d1ecf1';
        messageEl.style.color = '#0c5460';
        messageEl.style.border = '1px solid #bee5eb';
        break;
    }

    document.body.appendChild(messageEl);

    // Remove after 3 seconds
    setTimeout(() => {
      if (document.body.contains(messageEl)) {
        document.body.removeChild(messageEl);
      }
    }, 3000);
  }

  // Cleanup
  destroy() {
    // Remove event listeners
    this.eventBus.off('map:areaSelected');
    this.eventBus.off('search:success');

    // Clean up drawing state
    if (this.isDrawing) {
      this.stopDrawing();
    }

    // Clean up polygons
    const map = this.mapService.getMap('searchMap');
    if (map && this.currentPolygon) {
      map.removeLayer(this.currentPolygon);
    }

    // Clean up instruction
    this.hideDrawingInstruction();
  }
}

export default MapControls;