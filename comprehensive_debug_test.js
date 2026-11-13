const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function runComprehensiveTest() {
    const browser = await chromium.launch({
        headless: false,
        args: ['--disable-web-security', '--disable-features=VizDisplayCompositor']
    });

    const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
    });

    const page = await context.newPage();

    // Collect console logs and errors
    const consoleMessages = [];
    const jsErrors = [];
    const networkRequests = [];
    const networkResponses = [];

    page.on('console', msg => {
        consoleMessages.push({
            type: msg.type(),
            text: msg.text(),
            timestamp: new Date().toISOString()
        });
        console.log(`Console ${msg.type()}: ${msg.text()}`);
    });

    page.on('pageerror', error => {
        jsErrors.push({
            message: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString()
        });
        console.log(`Page Error: ${error.message}`);
    });

    page.on('request', request => {
        networkRequests.push({
            url: request.url(),
            method: request.method(),
            headers: request.headers(),
            timestamp: new Date().toISOString()
        });
    });

    page.on('response', response => {
        networkResponses.push({
            url: response.url(),
            status: response.status(),
            statusText: response.statusText(),
            headers: response.headers(),
            timestamp: new Date().toISOString()
        });
    });

    try {
        console.log('=== STARTING COMPREHENSIVE TEST ===');

        // Step 1: Navigate to the app
        console.log('Step 1: Navigating to localhost:4000...');
        await page.goto('http://localhost:4000', { waitUntil: 'networkidle' });

        // Take initial screenshot
        await page.screenshot({ path: 'test_screenshots/01_initial_load.png', fullPage: true });
        console.log('✓ Initial screenshot taken');

        // Wait a bit for everything to load
        await page.waitForTimeout(3000);

        // Step 2: Check page title and basic elements
        console.log('Step 2: Checking page structure...');
        const title = await page.title();
        console.log(`Page title: ${title}`);

        // Check if key elements are present
        const searchInput = await page.locator('#search-input').count();
        const searchButton = await page.locator('#search-button').count();
        const mapContainer = await page.locator('#map').count();
        const drawAreaButton = await page.locator('button:has-text("Draw Area")').count();
        const likeButton = await page.locator('button:has-text("Like")').count();
        const loveButton = await page.locator('button:has-text("Love")').count();

        console.log(`Elements found:
        - Search input: ${searchInput}
        - Search button: ${searchButton}
        - Map container: ${mapContainer}
        - Draw Area button: ${drawAreaButton}
        - Like button: ${likeButton}
        - Love button: ${loveButton}`);

        // Step 3: Check map loading
        console.log('Step 3: Checking map loading...');

        // Wait for map to potentially load
        await page.waitForTimeout(5000);

        // Check if Leaflet is loaded
        const leafletLoaded = await page.evaluate(() => {
            return typeof window.L !== 'undefined';
        });
        console.log(`Leaflet loaded: ${leafletLoaded}`);

        // Check map tiles
        const mapTiles = await page.locator('.leaflet-tile').count();
        console.log(`Map tiles loaded: ${mapTiles}`);

        // Take map screenshot
        await page.screenshot({ path: 'test_screenshots/02_map_state.png', fullPage: true });

        // Step 4: Test Draw Area button
        console.log('Step 4: Testing Draw Area button...');
        try {
            const drawAreaBtn = page.locator('button:has-text("Draw Area")');
            if (await drawAreaBtn.count() > 0) {
                await drawAreaBtn.click();
                await page.waitForTimeout(1000);

                // Check if drawing mode is active
                const isDrawingActive = await page.evaluate(() => {
                    return document.querySelector('.leaflet-draw-toolbar') !== null ||
                           document.body.classList.contains('drawing-mode') ||
                           window.drawingMode === true;
                });
                console.log(`Drawing mode active after click: ${isDrawingActive}`);

                await page.screenshot({ path: 'test_screenshots/03_draw_area_clicked.png', fullPage: true });
            } else {
                console.log('Draw Area button not found');
            }
        } catch (error) {
            console.log(`Error testing Draw Area button: ${error.message}`);
        }

        // Step 5: Test Like button
        console.log('Step 5: Testing Like button...');
        try {
            const likeBtn = page.locator('button:has-text("Like")');
            if (await likeBtn.count() > 0) {
                await likeBtn.click();
                await page.waitForTimeout(1000);
                await page.screenshot({ path: 'test_screenshots/04_like_clicked.png', fullPage: true });
            } else {
                console.log('Like button not found');
            }
        } catch (error) {
            console.log(`Error testing Like button: ${error.message}`);
        }

        // Step 6: Test Love button
        console.log('Step 6: Testing Love button...');
        try {
            const loveBtn = page.locator('button:has-text("Love")');
            if (await loveBtn.count() > 0) {
                await loveBtn.click();
                await page.waitForTimeout(1000);
                await page.screenshot({ path: 'test_screenshots/05_love_clicked.png', fullPage: true });
            } else {
                console.log('Love button not found');
            }
        } catch (error) {
            console.log(`Error testing Love button: ${error.message}`);
        }

        // Step 7: Test search functionality
        console.log('Step 7: Testing search functionality...');
        try {
            const searchInput = page.locator('#search-input');
            if (await searchInput.count() > 0) {
                await searchInput.fill('high ceilings, natural light');
                await page.waitForTimeout(500);

                const searchBtn = page.locator('#search-button');
                if (await searchBtn.count() > 0) {
                    // Clear previous network requests
                    networkRequests.length = 0;
                    networkResponses.length = 0;

                    await searchBtn.click();
                    console.log('Search button clicked, waiting for results...');

                    // Wait for potential search results
                    await page.waitForTimeout(10000);

                    // Check for results
                    const resultCards = await page.locator('.property-card, .result-item, .search-result').count();
                    console.log(`Search result cards found: ${resultCards}`);

                    // Check for loading indicators
                    const loadingIndicators = await page.locator('.loading, .spinner, .searching').count();
                    console.log(`Loading indicators: ${loadingIndicators}`);

                    await page.screenshot({ path: 'test_screenshots/06_search_results.png', fullPage: true });
                } else {
                    console.log('Search button not found');
                }
            } else {
                console.log('Search input not found');
            }
        } catch (error) {
            console.log(`Error testing search: ${error.message}`);
        }

        // Step 8: Check network activity during search
        console.log('Step 8: Analyzing network activity...');
        console.log(`Network requests during search: ${networkRequests.length}`);
        networkRequests.forEach((req, i) => {
            if (req.url.includes('/search') || req.url.includes('/api')) {
                console.log(`API Request ${i}: ${req.method} ${req.url}`);
            }
        });

        networkResponses.forEach((res, i) => {
            if (res.url.includes('/search') || res.url.includes('/api')) {
                console.log(`API Response ${i}: ${res.status} ${res.url}`);
            }
        });

        // Step 9: Check DOM structure and CSS
        console.log('Step 9: Checking DOM structure...');
        const mapContainerStyles = await page.locator('#map').evaluate(el => {
            const styles = window.getComputedStyle(el);
            return {
                width: styles.width,
                height: styles.height,
                display: styles.display,
                position: styles.position
            };
        });
        console.log('Map container styles:', mapContainerStyles);

        // Check for any hidden elements
        const hiddenElements = await page.evaluate(() => {
            const elements = document.querySelectorAll('*[style*="display: none"], *[style*="visibility: hidden"]');
            return Array.from(elements).map(el => ({
                tagName: el.tagName,
                className: el.className,
                id: el.id
            }));
        });
        console.log('Hidden elements:', hiddenElements);

        // Final screenshot
        await page.screenshot({ path: 'test_screenshots/07_final_state.png', fullPage: true });

        // Generate report
        const report = {
            timestamp: new Date().toISOString(),
            testResults: {
                pageLoaded: true,
                title: title,
                elementsFound: {
                    searchInput,
                    searchButton,
                    mapContainer,
                    drawAreaButton,
                    likeButton,
                    loveButton
                },
                mapStatus: {
                    leafletLoaded,
                    tilesLoaded: mapTiles,
                    containerStyles: mapContainerStyles
                },
                networkActivity: {
                    totalRequests: networkRequests.length,
                    totalResponses: networkResponses.length,
                    searchRequests: networkRequests.filter(req => req.url.includes('/search') || req.url.includes('/api')),
                    searchResponses: networkResponses.filter(res => res.url.includes('/search') || res.url.includes('/api'))
                }
            },
            consoleMessages: consoleMessages,
            jsErrors: jsErrors,
            networkRequests: networkRequests.slice(-20), // Last 20 requests
            networkResponses: networkResponses.slice(-20), // Last 20 responses
            hiddenElements: hiddenElements
        };

        // Save report
        fs.writeFileSync('test_report.json', JSON.stringify(report, null, 2));
        console.log('✓ Test report saved to test_report.json');

    } catch (error) {
        console.error('Test failed:', error);
        await page.screenshot({ path: 'test_screenshots/error_state.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

// Create screenshots directory
if (!fs.existsSync('test_screenshots')) {
    fs.mkdirSync('test_screenshots');
}

runComprehensiveTest().then(() => {
    console.log('=== TEST COMPLETED ===');
}).catch(console.error);