/**
 * API Service for handling all backend communication
 */
class ApiService {
  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
    this.controller = null;
  }

  /**
   * Make authenticated API request with error handling
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;

    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
    };

    const requestOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, requestOptions);

      // Handle rate limiting
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After') || 60;
        throw new Error(`Rate limit exceeded. Please try again in ${retryAfter} seconds.`);
      }

      // Check if response is ok
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          error: `HTTP ${response.status}: ${response.statusText}`
        }));
        throw new Error(errorData.error || `Request failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request was cancelled');
      }

      console.error('API Request failed:', error);
      throw error;
    }
  }

  /**
   * Cancel current request
   */
  cancelRequest() {
    if (this.controller) {
      this.controller.abort();
      this.controller = null;
    }
  }

  /**
   * Search for properties with semantic matching
   */
  async searchProperties(searchParams) {
    this.cancelRequest();
    this.controller = new AbortController();

    const requestBody = {
      query: searchParams.query || '',
      filters: {
        min_price: parseInt(searchParams.min_price) || 1000000,
        max_price: parseInt(searchParams.max_price) || 2000000,
        min_sqft: parseInt(searchParams.min_sqft) || 1000,
        max_sqft: parseInt(searchParams.max_sqft) || 2000,
        home_types: searchParams.home_types || ['house', 'condo', 'townhouse'],
        include_sold: searchParams.include_sold || false,
        max_sold_age_months: parseInt(searchParams.max_sold_age_months) || 6,
      },
      search_area: {
        center: searchParams.center || 'San Francisco, CA',
        radius_miles: parseFloat(searchParams.radius) || 2.0,
        auto_bounds: searchParams.auto_bounds !== false,
      },
      semantic: {
        enable_semantic_search: searchParams.enable_semantic !== false,
        semantic_weight: parseFloat(searchParams.semantic_weight) || 0.3,
        max_semantic_results: parseInt(searchParams.max_semantic_results) || 100,
        min_semantic_score: parseFloat(searchParams.min_semantic_score) || 0.0,
      },
      max_listings: parseInt(searchParams.max_listings) || 200,
    };

    return this.request('/properties', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      signal: this.controller.signal,
    });
  }

  /**
   * Get available neighborhoods
   */
  async getNeighborhoods() {
    return this.request('/neighborhoods');
  }

  /**
   * Debug search functionality
   */
  async debugSearch(query) {
    return this.request('/debug', {
      method: 'POST',
      body: JSON.stringify({ query }),
    });
  }

  /**
   * Health check
   */
  async healthCheck() {
    return fetch('/health').then(response => response.json());
  }
}

export default ApiService;