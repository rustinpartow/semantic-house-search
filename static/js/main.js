/**
 * Main Application Entry Point
 */
import ApiService from './services/ApiService.js';
import MapService from './services/MapService.js';
import SearchForm from './components/SearchForm.js';
import MapControls from './components/MapControls.js';
import EventBus from './utils/EventBus.js';
import { formatCurrency, formatSquareFeet, formatCompactPrice } from './utils/formatters.js';

class PropertySearchApp {
  constructor() {
    // Core services
    this.eventBus = new EventBus();
    this.apiService = new ApiService();
    this.mapService = new MapService();

    // Components
    this.searchForm = null;
    this.mapControls = null;

    // State
    this.currentResults = null;
    this.isLoading = false;

    // DOM elements
    this.loadingElement = document.getElementById('loading');
    this.resultsElement = document.getElementById('results');
    this.errorElement = document.getElementById('error');
    this.noResultsElement = document.getElementById('noResults');

    this.init();
  }

  async init() {
    try {
      this.setupEventListeners();
      this.initializeComponents();
      this.initializeMaps();

      console.log('Property Search App initialized successfully');
    } catch (error) {
      console.error('Failed to initialize app:', error);
      this.showError('Failed to initialize application');
    }
  }

  setupEventListeners() {
    // Search events
    this.eventBus.on('search:start', (searchParams) => {
      this.handleSearchStart(searchParams);
    });

    this.eventBus.on('search:success', (results) => {
      this.handleSearchSuccess(results);
    });

    this.eventBus.on('search:error', (error) => {
      this.handleSearchError(error);
    });

    // Map events
    this.eventBus.on('radius:change', ({ center, radius }) => {
      this.handleRadiusChange(center, radius);
    });

    // Window events
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });

    // Handle app errors
    window.addEventListener('error', (event) => {
      console.error('Unhandled error:', event.error);
      this.showError('An unexpected error occurred');
    });

    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      this.showError('An unexpected error occurred');
    });
  }

  initializeComponents() {
    // Initialize search form
    this.searchForm = new SearchForm(this.apiService, this.eventBus);

    // Initialize map controls
    this.mapControls = new MapControls(this.mapService, this.eventBus);

    // Focus on search input
    setTimeout(() => {
      if (this.searchForm) {
        this.searchForm.focus();
      }
    }, 100);
  }

  initializeMaps() {
    try {
      // Initialize search map
      if (document.getElementById('searchMap')) {
        this.mapService.initMap('searchMap', {
          center: [37.7749, -122.4194], // San Francisco
          zoom: 12,
        });

        // Draw initial search radius
        this.mapService.drawSearchRadius('searchMap', [37.7749, -122.4194], 2.0);
      }

      // Initialize results map (if exists)
      if (document.getElementById('resultsMap')) {
        this.mapService.initMap('resultsMap', {
          center: [37.7749, -122.4194],
          zoom: 12,
        });
      }
    } catch (error) {
      console.error('Failed to initialize maps:', error);
      // Maps are not critical, continue without them
    }
  }

  handleSearchStart(searchParams) {
    console.log('Search started:', searchParams);
    this.setLoading(true);
    this.hideError();
    this.hideNoResults();
    this.hideResults();
  }

  handleSearchSuccess(results) {
    console.log('Search completed:', results);
    this.setLoading(false);
    this.currentResults = results;

    if (results.success && results.properties && results.properties.length > 0) {
      this.displayResults(results);
      this.updateResultsMap(results.properties);
    } else {
      this.showNoResults(results.query);
    }
  }

  handleSearchError(error) {
    console.error('Search failed:', error);
    this.setLoading(false);
    this.showError(error.message || 'Search failed. Please try again.');
  }

  handleRadiusChange(center, radius) {
    try {
      // Update search map radius
      if (this.mapService.getMap('searchMap')) {
        // Convert center string to coordinates if needed
        const centerCoords = this.parseCenter(center);
        this.mapService.updateSearchArea('searchMap', centerCoords, radius);
      }
    } catch (error) {
      console.error('Failed to update map radius:', error);
    }
  }

  parseCenter(center) {
    // For now, default to San Francisco
    // In a real app, you'd geocode the address
    return [37.7749, -122.4194];
  }

  displayResults(results) {
    if (!this.resultsElement) return;

    const { properties, summary, query, interpreted_filters } = results;

    // Create results HTML
    const resultsHTML = this.createResultsHTML({
      properties,
      summary,
      query,
      interpreted_filters,
      count: properties.length,
    });

    this.resultsElement.innerHTML = resultsHTML;
    this.showResults();

    // Setup property card interactions
    this.setupPropertyCardEvents();
  }

  createResultsHTML({ properties, summary, query, count }) {
    const summaryHTML = summary ? `
      <div class="search-summary">
        <h3>Search Summary</h3>
        <p><strong>Query:</strong> "${query}"</p>
        <p><strong>Found:</strong> ${count} properties</p>
        ${summary.avg_price ? `<p><strong>Average Price:</strong> ${formatCurrency(summary.avg_price)}</p>` : ''}
        ${summary.avg_sqft ? `<p><strong>Average Size:</strong> ${formatSquareFeet(summary.avg_sqft)}</p>` : ''}
      </div>
    ` : '';

    const propertiesHTML = properties.map(property => this.createPropertyCardHTML(property)).join('');

    return `
      ${summaryHTML}
      <div class="properties-grid">
        ${propertiesHTML}
      </div>
    `;
  }

  createPropertyCardHTML(property) {
    const {
      address = 'Address not available',
      price = 0,
      sqft = 0,
      bedrooms = 0,
      bathrooms = 0,
      property_type = 'Unknown',
      semantic_score = 0,
    } = property;

    const pricePerSqft = price && sqft ? price / sqft : 0;

    return `
      <div class="property-card" data-property-id="${property.id || ''}">
        <div class="property-header">
          <h4 class="property-address">${address}</h4>
          <div class="property-price">${formatCurrency(price)}</div>
        </div>

        <div class="property-details">
          <div class="property-size">${formatSquareFeet(sqft)}</div>
          <div class="property-type">${property_type}</div>
          ${bedrooms > 0 ? `<div class="property-beds">${bedrooms} beds</div>` : ''}
          ${bathrooms > 0 ? `<div class="property-baths">${bathrooms} baths</div>` : ''}
        </div>

        <div class="property-metrics">
          ${pricePerSqft > 0 ? `<div class="price-per-sqft">${formatCurrency(pricePerSqft)}/sq ft</div>` : ''}
          ${semantic_score > 0 ? `<div class="semantic-score">Match: ${Math.round(semantic_score * 100)}%</div>` : ''}
        </div>

        <div class="property-actions">
          <button class="btn-view-map" data-lat="${property.latitude}" data-lng="${property.longitude}">
            View on Map
          </button>
        </div>
      </div>
    `;
  }

  setupPropertyCardEvents() {
    // View on map buttons
    const viewMapButtons = this.resultsElement.querySelectorAll('.btn-view-map');
    viewMapButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const lat = parseFloat(e.target.dataset.lat);
        const lng = parseFloat(e.target.dataset.lng);

        if (lat && lng) {
          this.focusMapOnProperty(lat, lng);
        }
      });
    });
  }

  focusMapOnProperty(lat, lng) {
    try {
      const resultsMap = this.mapService.getMap('resultsMap');
      if (resultsMap) {
        resultsMap.setView([lat, lng], 16);
      }
    } catch (error) {
      console.error('Failed to focus map on property:', error);
    }
  }

  updateResultsMap(properties) {
    try {
      if (this.mapService.getMap('resultsMap')) {
        this.mapService.addPropertyMarkers('resultsMap', properties);
      }
    } catch (error) {
      console.error('Failed to update results map:', error);
    }
  }

  // UI State Management
  setLoading(isLoading) {
    this.isLoading = isLoading;

    if (this.loadingElement) {
      this.loadingElement.style.display = isLoading ? 'block' : 'none';
    }
  }

  showResults() {
    if (this.resultsElement) {
      this.resultsElement.style.display = 'block';
      this.resultsElement.classList.remove('hidden');
    }
  }

  hideResults() {
    if (this.resultsElement) {
      this.resultsElement.style.display = 'none';
      this.resultsElement.classList.add('hidden');
    }
  }

  showError(message) {
    if (this.errorElement) {
      this.errorElement.textContent = message;
      this.errorElement.style.display = 'block';
    }
  }

  hideError() {
    if (this.errorElement) {
      this.errorElement.style.display = 'none';
    }
  }

  showNoResults(query) {
    if (this.noResultsElement) {
      this.noResultsElement.innerHTML = `
        <h3>No Properties Found</h3>
        <p>No properties were found matching your search "${query}".</p>
        <p>Try adjusting your search criteria or expanding your search area.</p>
      `;
      this.noResultsElement.style.display = 'block';
    }
  }

  hideNoResults() {
    if (this.noResultsElement) {
      this.noResultsElement.style.display = 'none';
    }
  }

  // Cleanup
  cleanup() {
    this.eventBus.clear();
    this.apiService.cancelRequest();

    // Cleanup components
    if (this.mapControls) {
      this.mapControls.destroy();
    }

    // Cleanup maps
    if (this.mapService) {
      this.mapService.destroyMap('searchMap');
      this.mapService.destroyMap('resultsMap');
    }
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.propertySearchApp = new PropertySearchApp();
});

// Handle module loading for older browsers
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PropertySearchApp;
}