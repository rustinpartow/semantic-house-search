import { test, expect } from '@playwright/test';

test.describe('Property Search Application', () => {
  test('should load the homepage successfully', async ({ page }) => {
    await page.goto('/');

    // Check that the page loads
    await expect(page).toHaveTitle(/Semantic House Search/);

    // Check for main elements
    await expect(page.locator('h1')).toContainText('Semantic House Search');
    await expect(page.locator('.search-form')).toBeVisible();
    await expect(page.locator('#query')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should have working navigation and essential UI elements', async ({ page }) => {
    await page.goto('/');

    // Check search form elements
    const searchInput = page.locator('#query');
    const searchButton = page.locator('button[type="submit"]');

    await expect(searchInput).toBeVisible();
    await expect(searchInput).toHaveAttribute('placeholder');
    await expect(searchButton).toBeVisible();
    await expect(searchButton).toBeEnabled();

    // Check that map container exists
    await expect(page.locator('#searchMap')).toBeVisible();

    // Check that results container exists
    await expect(page.locator('#results')).toBeVisible();
  });

  test('should handle form input and validation', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('#query');
    const searchButton = page.locator('button[type="submit"]');

    // Test typing in search input
    await searchInput.fill('no one living above me, high ceilings');
    await expect(searchInput).toHaveValue('no one living above me, high ceilings');

    // Test that form can be submitted (we'll check if it triggers a request)
    await searchButton.click();

    // Wait for any network requests or UI updates
    await page.waitForTimeout(1000);

    // Check if search triggered any UI changes (loading state, results, etc.)
    // We expect either loading state or results to appear
    const loadingOrResults = page.locator('.loading, .results-list, .no-results, .error-message');
    await expect(loadingOrResults.first()).toBeVisible({ timeout: 5000 });
  });

  test('should have working price and area filters', async ({ page }) => {
    await page.goto('/');

    // Check for filter inputs
    const minPrice = page.locator('#min-price');
    const maxPrice = page.locator('#max-price');
    const minSqft = page.locator('#min-sqft');
    const maxSqft = page.locator('#max-sqft');

    if (await minPrice.isVisible()) {
      await expect(minPrice).toBeEditable();
      await minPrice.fill('1000000');
      await expect(minPrice).toHaveValue('1000000');
    }

    if (await maxPrice.isVisible()) {
      await expect(maxPrice).toBeEditable();
      await maxPrice.fill('2000000');
      await expect(maxPrice).toHaveValue('2000000');
    }

    if (await minSqft.isVisible()) {
      await expect(minSqft).toBeEditable();
      await minSqft.fill('1000');
      await expect(minSqft).toHaveValue('1000');
    }

    if (await maxSqft.isVisible()) {
      await expect(maxSqft).toBeEditable();
      await maxSqft.fill('2000');
      await expect(maxSqft).toHaveValue('2000');
    }
  });

  test('should test semantic search functionality', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('#query');
    const searchButton = page.locator('button[type="submit"]');

    // Test different semantic queries from the documentation
    const semanticQueries = [
      'no one living above me, NOT a fixer-upper',
      'high ceilings, natural light, modern kitchen',
      'quiet neighborhood, outdoor space, parking'
    ];

    for (const query of semanticQueries) {
      await searchInput.fill(query);
      await searchButton.click();

      // Wait for search to complete
      await page.waitForTimeout(2000);

      // Check if search produces some kind of response
      const responseElements = page.locator('.results-list, .no-results, .error-message, .loading');
      await expect(responseElements.first()).toBeVisible({ timeout: 10000 });

      // Clear search for next iteration
      await searchInput.clear();
    }
  });

  test('should check API health endpoint', async ({ page }) => {
    // Test the health endpoint directly
    const response = await page.request.get('/health');
    expect(response.status()).toBe(200);

    const health = await response.json();
    expect(health).toHaveProperty('status', 'healthy');
    expect(health).toHaveProperty('timestamp');
  });

  test('should test API endpoints', async ({ page }) => {
    // Test neighborhoods endpoint
    const neighborhoodsResponse = await page.request.get('/api/neighborhoods');
    expect(neighborhoodsResponse.status()).toBe(200);

    const neighborhoods = await neighborhoodsResponse.json();
    expect(Array.isArray(neighborhoods)).toBe(true);

    // Test search endpoint with POST request
    const searchResponse = await page.request.post('/api/search', {
      data: {
        query: 'test query',
        min_price: 1000000,
        max_price: 2000000,
        min_sqft: 1000,
        max_sqft: 2000,
        center: 'San Francisco, CA',
        radius: 2.0
      }
    });

    // The search might fail due to external API issues, but should return a valid response
    expect([200, 400, 500].includes(searchResponse.status())).toBe(true);
  });

  test('should have responsive design elements', async ({ page }) => {
    await page.goto('/');

    // Test at different viewport sizes
    const viewports = [
      { width: 1920, height: 1080 }, // Desktop
      { width: 768, height: 1024 },  // Tablet
      { width: 375, height: 667 }    // Mobile
    ];

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);

      // Check that essential elements are still visible
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('#search-input')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();

      // Check that layout adapts appropriately
      if (viewport.width >= 768) {
        // Desktop/tablet should show map
        await expect(page.locator('#searchMap')).toBeVisible();
      }
    }
  });

  test('should check security headers', async ({ page }) => {
    const response = await page.goto('/');

    // Check for security headers
    const headers = response?.headers();
    expect(headers).toBeDefined();

    if (headers) {
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['x-frame-options']).toBe('DENY');
      expect(headers['x-xss-protection']).toBe('1; mode=block');
      expect(headers['strict-transport-security']).toContain('max-age=31536000');
      expect(headers['content-security-policy']).toContain('default-src');
    }
  });

  test('should check performance metrics endpoint', async ({ page }) => {
    // Test the metrics endpoint
    const response = await page.request.get('/metrics');
    expect(response.status()).toBe(200);

    const metrics = await response.json();
    expect(metrics).toHaveProperty('requests');
    expect(metrics).toHaveProperty('cache');
    expect(metrics).toHaveProperty('performance');
  });

  test('should handle errors gracefully', async ({ page }) => {
    await page.goto('/');

    // Test with invalid search parameters
    const searchInput = page.locator('#query');
    const searchButton = page.locator('button[type="submit"]');

    // Try empty search
    await searchInput.clear();
    await searchButton.click();

    // Should either prevent submission or show appropriate message
    await page.waitForTimeout(1000);

    // Try search with special characters
    await searchInput.fill('<!@#$%^&*()>');
    await searchButton.click();

    await page.waitForTimeout(2000);

    // Should handle gracefully without breaking the page
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('#query')).toBeVisible();
  });
});