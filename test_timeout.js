const { chromium } = require('playwright');

async function testTimeout() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        console.log('=== TESTING SEARCH WITH TIMEOUT AND DEMO DATA ===');

        await page.goto('http://localhost:4000');
        await page.waitForTimeout(3000);

        console.log('App loaded, testing search timeout behavior...');

        // Clear cache to ensure fresh test
        await page.evaluate(() => {
            localStorage.clear();
            sessionStorage.clear();
        });

        // Fill search query
        await page.fill('#query', 'luxury modern apartment with city views');
        console.log('Search query entered: "luxury modern apartment with city views"');

        // Monitor API call timing
        const startTime = Date.now();
        let apiResponse = null;
        let responseTime = null;

        page.on('response', async response => {
            if (response.url().includes('/api/properties')) {
                responseTime = Date.now() - startTime;
                console.log(`⏱️  API Response time: ${responseTime}ms`);

                try {
                    apiResponse = await response.json();
                    console.log('🔍 API Response:', {
                        success: apiResponse.success,
                        propertyCount: apiResponse.properties?.length || 0,
                        isDemo: apiResponse.is_demo_data,
                        error: apiResponse.error
                    });
                } catch (e) {
                    console.log('❌ Failed to parse API response:', e.message);
                }
            }
        });

        // Click search
        console.log('Clicking search button...');
        await page.click('#searchBtn');

        // Wait for response (should be quick with timeout)
        await page.waitForTimeout(12000); // Wait 12 seconds max

        console.log(`Total response time: ${responseTime}ms`);

        if (apiResponse) {
            if (apiResponse.is_demo_data) {
                console.log('✅ Demo data fallback working! Properties:', apiResponse.properties?.length);
                console.log('📊 Sample property:', {
                    address: apiResponse.properties?.[0]?.address,
                    price: apiResponse.properties?.[0]?.price,
                    semantic_score: apiResponse.properties?.[0]?.semantic_score
                });
            } else {
                console.log('🔍 Real data returned:', apiResponse.properties?.length, 'properties');
            }
        } else {
            console.log('❌ No API response received');
        }

        // Check UI state
        const uiState = await page.evaluate(() => {
            const results = document.getElementById('results');
            const properties = results?.querySelectorAll('.property-card');

            return {
                resultsVisible: results?.style.display !== 'none' && !results?.classList.contains('hidden'),
                propertyCards: properties?.length || 0,
                hasContent: (results?.innerHTML?.length || 0) > 100
            };
        });

        console.log('🖥️  UI State:', uiState);

        if (responseTime && responseTime < 10000) {
            console.log('✅ PASS: Response time under 10 seconds');
        } else {
            console.log('❌ FAIL: Response took too long or no response');
        }

        await page.screenshot({ path: 'test_timeout_result.png', fullPage: true });
        console.log('Screenshot saved as test_timeout_result.png');

    } catch (error) {
        console.error('❌ Test error:', error);
        await page.screenshot({ path: 'test_timeout_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

testTimeout().catch(console.error);