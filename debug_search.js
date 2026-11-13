const { chromium } = require('playwright');

async function debugSearch() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Monitor all network requests
    page.on('request', request => {
        console.log('📤 REQUEST:', request.method(), request.url());
    });

    page.on('response', response => {
        console.log('📥 RESPONSE:', response.status(), response.url());
        if (response.url().includes('/api/properties')) {
            console.log('🎯 API RESPONSE STATUS:', response.status());
        }
    });

    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.log('❌ Console ERROR:', msg.text());
        } else if (msg.type() === 'warning') {
            console.log('⚠️  Console WARNING:', msg.text());
        }
    });

    try {
        console.log('=== DEBUGGING SEARCH FUNCTIONALITY ===');

        await page.goto('http://localhost:4000');
        await page.waitForTimeout(3000);

        console.log('App loaded, now testing search...');

        // Fill in search query
        await page.fill('#query', 'modern apartment');
        console.log('Search query entered: "modern apartment"');

        // Monitor API response
        let apiResponse = null;
        page.on('response', async response => {
            if (response.url().includes('/api/properties')) {
                try {
                    apiResponse = await response.json();
                    console.log('🔍 API Response received:', JSON.stringify(apiResponse, null, 2));
                } catch (e) {
                    console.log('❌ Failed to parse API response:', e.message);
                }
            }
        });

        // Click search button
        console.log('Clicking search button...');
        await page.click('#searchBtn');

        // Wait for response
        console.log('Waiting for API response...');
        await page.waitForTimeout(10000);

        // Check UI state after search
        const uiState = await page.evaluate(() => {
            const loading = document.getElementById('loading');
            const results = document.getElementById('results');
            const error = document.getElementById('error');
            const noResults = document.getElementById('noResults');

            return {
                loading: {
                    display: loading?.style.display,
                    visible: loading?.offsetParent !== null
                },
                results: {
                    display: results?.style.display,
                    visible: results?.offsetParent !== null,
                    hasContent: (results?.innerHTML?.length || 0) > 100
                },
                error: {
                    display: error?.style.display,
                    visible: error?.offsetParent !== null,
                    text: error?.textContent?.trim()
                },
                noResults: {
                    display: noResults?.style.display,
                    visible: noResults?.offsetParent !== null,
                    text: noResults?.textContent?.trim()
                }
            };
        });

        console.log('UI State after search:', JSON.stringify(uiState, null, 2));

        if (apiResponse) {
            console.log('✅ API Response received successfully');
            console.log('Properties found:', apiResponse.properties?.length || 0);
            console.log('Search success:', apiResponse.success);
        } else {
            console.log('❌ No API response received');
        }

        // Check if search results are being displayed
        const resultsContent = await page.evaluate(() => {
            const results = document.getElementById('results');
            return {
                innerHTML: results?.innerHTML?.substring(0, 500) + '...',
                hasHiddenClass: results?.classList.contains('hidden'),
                display: results?.style.display
            };
        });

        console.log('Results content state:', resultsContent);

        await page.screenshot({ path: 'debug_search_final.png', fullPage: true });
        console.log('Screenshot saved as debug_search_final.png');

    } catch (error) {
        console.error('❌ Test error:', error);
        await page.screenshot({ path: 'debug_search_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

debugSearch().catch(console.error);