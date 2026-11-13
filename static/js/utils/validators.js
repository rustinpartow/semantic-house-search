/**
 * Utility functions for validation
 */

/**
 * Validate email format
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate price range
 */
export function validatePriceRange(minPrice, maxPrice) {
  const errors = [];

  if (minPrice < 0) {
    errors.push('Minimum price cannot be negative');
  }

  if (maxPrice < 0) {
    errors.push('Maximum price cannot be negative');
  }

  if (minPrice > maxPrice) {
    errors.push('Maximum price must be greater than minimum price');
  }

  if (maxPrice > 50000000) {
    errors.push('Maximum price cannot exceed $50,000,000');
  }

  return errors;
}

/**
 * Validate square footage range
 */
export function validateSqftRange(minSqft, maxSqft) {
  const errors = [];

  if (minSqft < 0) {
    errors.push('Minimum square footage cannot be negative');
  }

  if (maxSqft < 0) {
    errors.push('Maximum square footage cannot be negative');
  }

  if (minSqft > maxSqft) {
    errors.push('Maximum square footage must be greater than minimum square footage');
  }

  if (maxSqft > 50000) {
    errors.push('Maximum square footage cannot exceed 50,000');
  }

  return errors;
}

/**
 * Validate search query
 */
export function validateSearchQuery(query) {
  const errors = [];

  if (!query || typeof query !== 'string') {
    errors.push('Search query is required');
    return errors;
  }

  const trimmedQuery = query.trim();

  if (trimmedQuery.length < 3) {
    errors.push('Search query must be at least 3 characters long');
  }

  if (trimmedQuery.length > 500) {
    errors.push('Search query cannot exceed 500 characters');
  }

  // Check for potentially dangerous characters
  const dangerousChars = /<|>|"|'|&/;
  if (dangerousChars.test(trimmedQuery)) {
    errors.push('Search query contains invalid characters');
  }

  return errors;
}

/**
 * Validate search radius
 */
export function validateRadius(radius) {
  const errors = [];

  if (typeof radius !== 'number' || isNaN(radius)) {
    errors.push('Radius must be a valid number');
    return errors;
  }

  if (radius < 0.1) {
    errors.push('Radius must be at least 0.1 miles');
  }

  if (radius > 20) {
    errors.push('Radius cannot exceed 20 miles');
  }

  return errors;
}

/**
 * Validate center location
 */
export function validateCenter(center) {
  const errors = [];

  if (!center || typeof center !== 'string') {
    errors.push('Center location is required');
    return errors;
  }

  const trimmedCenter = center.trim();

  if (trimmedCenter.length < 3) {
    errors.push('Center location must be at least 3 characters long');
  }

  if (trimmedCenter.length > 100) {
    errors.push('Center location cannot exceed 100 characters');
  }

  return errors;
}

/**
 * Validate form data
 */
export function validateSearchForm(formData) {
  const errors = {};

  // Validate query
  const queryErrors = validateSearchQuery(formData.query);
  if (queryErrors.length > 0) {
    errors.query = queryErrors;
  }

  // Validate price range
  const priceErrors = validatePriceRange(
    parseInt(formData.min_price),
    parseInt(formData.max_price)
  );
  if (priceErrors.length > 0) {
    errors.price = priceErrors;
  }

  // Validate square footage range
  const sqftErrors = validateSqftRange(
    parseInt(formData.min_sqft),
    parseInt(formData.max_sqft)
  );
  if (sqftErrors.length > 0) {
    errors.sqft = sqftErrors;
  }

  // Validate radius
  const radiusErrors = validateRadius(parseFloat(formData.radius));
  if (radiusErrors.length > 0) {
    errors.radius = radiusErrors;
  }

  // Validate center
  const centerErrors = validateCenter(formData.center);
  if (centerErrors.length > 0) {
    errors.center = centerErrors;
  }

  return errors;
}

/**
 * Check if validation errors exist
 */
export function hasValidationErrors(errors) {
  return Object.keys(errors).length > 0;
}

/**
 * Sanitize input string
 */
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;

  return input
    .replace(/[<>"'&]/g, '') // Remove dangerous HTML characters
    .trim();
}

/**
 * Debounce function for search inputs
 */
export function debounce(func, delay) {
  let timeoutId;

  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}