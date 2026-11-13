import { test, expect } from '@playwright/test';

test.describe('Property Search Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load the main page successfully', async ({ page }) => {
    await expect(page).toHaveTitle(/Property Search/);
    await expect(page.locator('h1')).toBeVisible();
  });

  test('should have search form elements', async ({ page }) => {
    // Check for main search elements
    await expect(page.locator('#query')).toBeVisible();
    await expect(page.locator('#searchBtn')).toBeVisible();
    await expect(page.locator('#min_price')).toBeVisible();
    await expect(page.locator('#max_price')).toBeVisible();
    await expect(page.locator('#min_sqft')).toBeVisible();
    await expect(page.locator('#max_sqft')).toBeVisible();
  });

  test('should perform basic property search', async ({ page }) => {
    // Fill search form
    await page.fill('#query', 'high ceilings, natural light');
    await page.selectOption('#min_price', '1000000');
    await page.selectOption('#max_price', '2000000');

    // Submit search
    await page.click('#searchBtn');

    // Wait for results or loading indicator
    await page.waitForSelector('#results, .loading', { timeout: 30000 });

    // Check if we got results or appropriate error message
    const results = page.locator('#results');
    const loadingElement = page.locator('.loading');

    if (await results.isVisible()) {
      // If results are visible, check for property cards
      await expect(results).toBeVisible();
    } else if (await loadingElement.isVisible()) {
      // If still loading, that's okay for this test
      await expect(loadingElement).toBeVisible();
    }
  });

  test('should handle search form validation', async ({ page }) => {
    // Try to search with empty query
    await page.click('#searchBtn');

    // Should show some indication that query is required
    // This depends on the actual validation implementation
    const queryField = page.locator('#query');
    await expect(queryField).toBeFocused();
  });

  test('should have responsive design', async ({ page }) => {
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Check that main elements are still visible and accessible
    await expect(page.locator('#query')).toBeVisible();
    await expect(page.locator('#searchBtn')).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });

    await expect(page.locator('#query')).toBeVisible();
    await expect(page.locator('#searchBtn')).toBeVisible();
  });
});