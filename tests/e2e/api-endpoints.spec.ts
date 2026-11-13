import { test, expect } from '@playwright/test';

test.describe('API Endpoints', () => {
  test('health endpoint should return healthy status', async ({ request }) => {
    const response = await request.get('/health');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data.status).toBe('healthy');
    expect(data.timestamp).toBeDefined();
  });

  test('neighborhoods endpoint should return list', async ({ request }) => {
    const response = await request.get('/api/neighborhoods');
    expect(response.ok()).toBeTruthy();

    const neighborhoods = await response.json();
    expect(Array.isArray(neighborhoods)).toBeTruthy();
    expect(neighborhoods.length).toBeGreaterThan(0);
    expect(neighborhoods).toContain('Mission District');
    expect(neighborhoods).toContain('SOMA');
  });

  test('search endpoint should handle POST requests', async ({ request }) => {
    const searchData = {
      query: 'modern apartment',
      min_price: 1000000,
      max_price: 2000000,
      min_sqft: 1000,
      max_sqft: 2000,
      center: 'San Francisco, CA',
      radius: 2.0,
    };

    const response = await request.post('/api/properties', {
      data: searchData,
    });

    // Should return 200, 404 (no results), or 500 (service unavailable)
    expect([200, 404, 500]).toContain(response.status());

    const data = await response.json();
    expect(data).toHaveProperty('success');
    expect(data).toHaveProperty('query');

    if (response.status() === 200) {
      expect(data.success).toBe(true);
      expect(data.properties).toBeDefined();
      expect(Array.isArray(data.properties)).toBeTruthy();
    }
  });

  test('search endpoint should validate required fields', async ({ request }) => {
    // Send request without query
    const response = await request.post('/api/properties', {
      data: {},
    });

    // Should handle missing fields gracefully
    expect([400, 404, 500]).toContain(response.status());

    const data = await response.json();
    expect(data).toHaveProperty('success');
  });

  test('debug search endpoint should work', async ({ request }) => {
    const response = await request.post('/api/debug', {
      data: { query: 'test search' },
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data).toHaveProperty('query');
    expect(data).toHaveProperty('service_available');
    expect(data.query).toBe('test search');
  });

  test('zillow test endpoint should work', async ({ request }) => {
    const response = await request.get('/test/zillow');

    // Should return either success or failure, but not error
    expect([200, 500]).toContain(response.status());

    const data = await response.json();
    expect(data).toHaveProperty('success');
    expect(typeof data.success).toBe('boolean');
  });

  test('non-existent endpoint should return 404', async ({ request }) => {
    const response = await request.get('/api/non-existent');
    expect(response.status()).toBe(404);

    const data = await response.json();
    expect(data.error).toBe('Not found');
  });
});