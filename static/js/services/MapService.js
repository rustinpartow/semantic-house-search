/**
 * Map Service for handling all map-related functionality
 */
class MapService {
  constructor() {
    this.maps = new Map();
    this.circles = new Map();
    this.markers = new Map();
    this.markerCluster = null;
  }

  /**
   * Initialize a new map
   */
  initMap(containerId, options = {}) {
    const defaultOptions = {
      center: [37.7749, -122.4194], // San Francisco
      zoom: 12,
      minZoom: 10,
      maxZoom: 18,
    };

    const mapOptions = { ...defaultOptions, ...options };

    try {
      const map = L.map(containerId).setView(mapOptions.center, mapOptions.zoom);

      // Add tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: mapOptions.maxZoom,
        minZoom: mapOptions.minZoom,
      }).addTo(map);

      this.maps.set(containerId, map);
      return map;
    } catch (error) {
      console.error(`Failed to initialize map for ${containerId}:`, error);
      throw new Error(`Map initialization failed: ${error.message}`);
    }
  }

  /**
   * Get map instance
   */
  getMap(containerId) {
    return this.maps.get(containerId);
  }

  /**
   * Draw search radius circle
   */
  drawSearchRadius(containerId, center, radiusMiles, options = {}) {
    const map = this.getMap(containerId);
    if (!map) {
      throw new Error(`Map not found: ${containerId}`);
    }

    // Remove existing circle
    this.removeSearchRadius(containerId);

    const defaultOptions = {
      color: '#3388ff',
      fillColor: '#3388ff',
      fillOpacity: 0.1,
      weight: 2,
    };

    const circleOptions = { ...defaultOptions, ...options };

    // Convert miles to meters for Leaflet
    const radiusMeters = radiusMiles * 1609.34;

    const circle = L.circle(center, {
      radius: radiusMeters,
      ...circleOptions,
    }).addTo(map);

    this.circles.set(containerId, circle);

    // Fit map to circle bounds with padding
    const bounds = circle.getBounds();
    map.fitBounds(bounds, { padding: [20, 20] });

    return circle;
  }

  /**
   * Remove search radius circle
   */
  removeSearchRadius(containerId) {
    const circle = this.circles.get(containerId);
    if (circle) {
      const map = this.getMap(containerId);
      if (map) {
        map.removeLayer(circle);
      }
      this.circles.delete(containerId);
    }
  }

  /**
   * Add property markers to map
   */
  addPropertyMarkers(containerId, properties, options = {}) {
    const map = this.getMap(containerId);
    if (!map) {
      throw new Error(`Map not found: ${containerId}`);
    }

    // Clear existing markers
    this.clearMarkers(containerId);

    const markers = [];

    properties.forEach((property, index) => {
      if (!property.latitude || !property.longitude) {
        console.warn('Property missing coordinates:', property);
        return;
      }

      try {
        const marker = this.createPropertyMarker(property, options);
        markers.push(marker);
      } catch (error) {
        console.error('Failed to create marker for property:', property, error);
      }
    });

    if (markers.length > 0) {
      // Use marker clustering for better performance
      if (window.L && window.L.markerClusterGroup) {
        this.markerCluster = L.markerClusterGroup({
          chunkedLoading: true,
          maxClusterRadius: 50,
        });

        markers.forEach(marker => this.markerCluster.addLayer(marker));
        map.addLayer(this.markerCluster);
      } else {
        // Fallback without clustering
        markers.forEach(marker => marker.addTo(map));
      }

      this.markers.set(containerId, markers);

      // Fit map to show all markers
      if (markers.length > 1) {
        const group = new L.featureGroup(markers);
        map.fitBounds(group.getBounds(), { padding: [20, 20] });
      }
    }

    return markers;
  }

  /**
   * Create a property marker
   */
  createPropertyMarker(property, options = {}) {
    const { latitude, longitude } = property;

    // Create custom icon based on property type
    const iconOptions = this.getPropertyIcon(property);

    const marker = L.marker([latitude, longitude], {
      icon: L.divIcon(iconOptions),
      ...options,
    });

    // Create popup content
    const popupContent = this.createPropertyPopup(property);
    marker.bindPopup(popupContent, {
      maxWidth: 300,
      className: 'property-popup',
    });

    return marker;
  }

  /**
   * Get property icon configuration
   */
  getPropertyIcon(property) {
    const price = property.price || 0;
    const priceRange = this.getPriceRange(price);

    return {
      className: `property-marker ${priceRange}`,
      html: `<div class="marker-content">
        <span class="price">${this.formatPrice(price)}</span>
      </div>`,
      iconSize: [60, 30],
      iconAnchor: [30, 30],
    };
  }

  /**
   * Get price range class
   */
  getPriceRange(price) {
    if (price < 1000000) return 'price-low';
    if (price < 2000000) return 'price-medium';
    if (price < 3000000) return 'price-high';
    return 'price-luxury';
  }

  /**
   * Format price for display
   */
  formatPrice(price) {
    if (price >= 1000000) {
      return `$${(price / 1000000).toFixed(1)}M`;
    }
    if (price >= 1000) {
      return `$${(price / 1000).toFixed(0)}K`;
    }
    return `$${price}`;
  }

  /**
   * Create property popup content
   */
  createPropertyPopup(property) {
    const {
      address = 'Address not available',
      price = 0,
      sqft = 0,
      bedrooms = 0,
      bathrooms = 0,
      property_type = 'Unknown',
      description = '',
    } = property;

    return `
      <div class="property-popup-content">
        <h4>${address}</h4>
        <div class="property-details">
          <p><strong>Price:</strong> ${this.formatFullPrice(price)}</p>
          <p><strong>Size:</strong> ${sqft.toLocaleString()} sq ft</p>
          <p><strong>Type:</strong> ${property_type}</p>
          ${bedrooms > 0 ? `<p><strong>Bedrooms:</strong> ${bedrooms}</p>` : ''}
          ${bathrooms > 0 ? `<p><strong>Bathrooms:</strong> ${bathrooms}</p>` : ''}
        </div>
        ${description ? `<p class="description">${description}</p>` : ''}
      </div>
    `;
  }

  /**
   * Format full price for display
   */
  formatFullPrice(price) {
    return price.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }

  /**
   * Clear all markers from map
   */
  clearMarkers(containerId) {
    const map = this.getMap(containerId);
    if (!map) return;

    // Clear marker cluster
    if (this.markerCluster) {
      map.removeLayer(this.markerCluster);
      this.markerCluster = null;
    }

    // Clear individual markers
    const markers = this.markers.get(containerId) || [];
    markers.forEach(marker => {
      if (map.hasLayer(marker)) {
        map.removeLayer(marker);
      }
    });

    this.markers.delete(containerId);
  }

  /**
   * Update map center and radius
   */
  updateSearchArea(containerId, center, radiusMiles) {
    const map = this.getMap(containerId);
    if (!map) return;

    // Update center
    map.setView(center, map.getZoom());

    // Update radius circle
    this.drawSearchRadius(containerId, center, radiusMiles);
  }

  /**
   * Cleanup map resources
   */
  destroyMap(containerId) {
    const map = this.getMap(containerId);
    if (map) {
      this.clearMarkers(containerId);
      this.removeSearchRadius(containerId);
      map.remove();
      this.maps.delete(containerId);
    }
  }
}

export default MapService;