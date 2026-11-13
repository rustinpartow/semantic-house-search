/**
 * Utility functions for formatting data
 */

/**
 * Format currency
 */
export function formatCurrency(amount, options = {}) {
  const defaultOptions = {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  };

  return amount.toLocaleString('en-US', { ...defaultOptions, ...options });
}

/**
 * Format number with commas
 */
export function formatNumber(number) {
  return number.toLocaleString('en-US');
}

/**
 * Format square footage
 */
export function formatSquareFeet(sqft) {
  return `${formatNumber(sqft)} sq ft`;
}

/**
 * Format price per square foot
 */
export function formatPricePerSqft(price, sqft) {
  if (!price || !sqft) return 'N/A';
  const pricePerSqft = price / sqft;
  return formatCurrency(pricePerSqft);
}

/**
 * Format compact price (e.g., $1.2M, $850K)
 */
export function formatCompactPrice(price) {
  if (price >= 1000000) {
    return `$${(price / 1000000).toFixed(1)}M`;
  }
  if (price >= 1000) {
    return `$${(price / 1000).toFixed(0)}K`;
  }
  return `$${price}`;
}

/**
 * Format date
 */
export function formatDate(dateString, options = {}) {
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };

  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { ...defaultOptions, ...options });
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return formatDate(dateString);
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text, maxLength = 100) {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}

/**
 * Format property type for display
 */
export function formatPropertyType(type) {
  const typeMap = {
    'single_family': 'Single Family',
    'multi_family': 'Multi Family',
    'condo': 'Condominium',
    'townhouse': 'Townhouse',
    'mobile': 'Mobile Home',
    'land': 'Land',
    'other': 'Other',
  };

  return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
}

/**
 * Format bedrooms/bathrooms
 */
export function formatBedsBaths(bedrooms, bathrooms) {
  const beds = bedrooms > 0 ? `${bedrooms} bed${bedrooms > 1 ? 's' : ''}` : '';
  const baths = bathrooms > 0 ? `${bathrooms} bath${bathrooms > 1 ? 's' : ''}` : '';

  if (beds && baths) return `${beds}, ${baths}`;
  if (beds) return beds;
  if (baths) return baths;
  return 'Studio';
}

/**
 * Format score percentage
 */
export function formatScore(score) {
  if (typeof score !== 'number') return 'N/A';
  return `${Math.round(score * 100)}%`;
}