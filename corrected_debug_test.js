const { chromium } = require('playwright');
const fs = require('fs');

async function runCorrectedTest() {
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
        if (response.status() >= 400) {
            console.log(`HTTP Error: ${response.status()} ${response.url()}`);
        }
    });

    try {
        console.log('=== STARTING CORRECTED TEST ===');

        // Step 1: Navigate to the app
        console.log('Step 1: Navigating to localhost:4000...');
        await page.goto('http://localhost:4000', { waitUntil: 'networkidle' });

        // Take initial screenshot
        await page.screenshot({ path: 'corrected_screenshots/01_initial_load.png', fullPage: true });
        console.log('✓ Initial screenshot taken');

        // Wait for page to fully load
        await page.waitForTimeout(3000);

        // Step 2: Check page structure with correct IDs
        console.log('Step 2: Checking page structure with correct IDs...');
        const title = await page.title();
        console.log(`Page title: ${title}`);

        // Check actual element IDs from the HTML
        const queryTextarea = await page.locator('#query').count();
        const searchButton = await page.locator('#searchBtn').count();
        const searchMap = await page.locator('#searchMap').count();
        const drawAreaButton = await page.locator('#drawPolygon').count();
        const likeButton = await page.locator('#likeArea').count();
        const loveButton = await page.locator('#loveArea').count();

        console.log(`Elements found:
        - Query textarea (#query): ${queryTextarea}
        - Search button (#searchBtn): ${searchButton}
        - Search map (#searchMap): ${searchMap}
        - Draw Area button (#drawPolygon): ${drawAreaButton}
        - Like button (#likeArea): ${likeButton}
        - Love button (#loveArea): ${loveButton}`);

        // Step 3: Check JavaScript and CSS loading
        console.log('Step 3: Checking JavaScript and CSS loading...');

        // Check if main.js loaded and initialized
        const mainJsLoaded = await page.evaluate(() => {
            return typeof window.PropertySearchApp !== 'undefined';
        });
        console.log(`Main JS module loaded: ${mainJsLoaded}`);

        // Check if Leaflet is loaded
        const leafletLoaded = await page.evaluate(() => {
            return typeof window.L !== 'undefined';
        });
        console.log(`Leaflet loaded: ${leafletLoaded}`);

        // Step 4: Check map initialization
        console.log('Step 4: Checking map initialization...');

        // Wait for map to potentially load
        await page.waitForTimeout(5000);

        // Check map container and tiles
        const mapContainer = await page.locator('#searchMap');
        const mapExists = await mapContainer.count();
        console.log(`Map container exists: ${mapExists}`);

        if (mapExists > 0) {
            const mapStyles = await mapContainer.evaluate(el => {
                const styles = window.getComputedStyle(el);
                return {
                    width: styles.width,
                    height: styles.height,
                    display: styles.display,
                    position: styles.position,
                    background: styles.background
                };
            });
            console.log('Map container styles:', mapStyles);

            // Check for Leaflet map instance
            const leafletMapExists = await page.evaluate(() => {
                const mapEl = document.getElementById('searchMap');
                return mapEl && mapEl._leaflet_id !== undefined;
            });
            console.log(`Leaflet map instance exists: ${leafletMapExists}`);

            // Count map tiles
            const mapTiles = await page.locator('#searchMap .leaflet-tile').count();
            console.log(`Map tiles loaded: ${mapTiles}`);

            // Check for map controls
            const leafletControls = await page.locator('#searchMap .leaflet-control').count();
            console.log(`Leaflet controls found: ${leafletControls}`);
        }

        await page.screenshot({ path: 'corrected_screenshots/02_map_state.png', fullPage: true });

        // Step 5: Test Draw Area button functionality
        console.log('Step 5: Testing Draw Area button...');
        try {
            const drawBtn = page.locator('#drawPolygon');
            if (await drawBtn.count() > 0) {
                // Check initial button state
                const initialClasses = await drawBtn.getAttribute('class');
                console.log(`Draw button initial classes: ${initialClasses}`);

                await drawBtn.click();
                await page.waitForTimeout(1000);

                // Check button state after click
                const afterClickClasses = await drawBtn.getAttribute('class');
                console.log(`Draw button classes after click: ${afterClickClasses}`);

                // Check if any drawing controls appeared
                const drawingControls = await page.locator('.leaflet-draw-toolbar, .leaflet-draw').count();
                console.log(`Drawing controls visible: ${drawingControls}`);

                // Check for any JavaScript events or state changes
                const drawingState = await page.evaluate(() => {
                    return {
                        activeDrawing: window.activeDrawing || false,
                        drawingMode: window.drawingMode || false,
                        currentTool: window.currentTool || 'none'
                    };
                });
                console.log('Drawing state:', drawingState);

                await page.screenshot({ path: 'corrected_screenshots/03_draw_area_clicked.png', fullPage: true });
            }
        } catch (error) {
            console.log(`Error testing Draw Area button: ${error.message}`);
        }

        // Step 6: Test Like button
        console.log('Step 6: Testing Like button...');
        try {
            const likeBtn = page.locator('#likeArea');
            if (await likeBtn.count() > 0) {
                const initialClasses = await likeBtn.getAttribute('class');
                console.log(`Like button initial classes: ${initialClasses}`);

                await likeBtn.click();
                await page.waitForTimeout(1000);

                const afterClickClasses = await likeBtn.getAttribute('class');
                console.log(`Like button classes after click: ${afterClickClasses}`);

                await page.screenshot({ path: 'corrected_screenshots/04_like_clicked.png', fullPage: true });
            }
        } catch (error) {
            console.log(`Error testing Like button: ${error.message}`);
        }

        // Step 7: Test Love button
        console.log('Step 7: Testing Love button...');
        try {
            const loveBtn = page.locator('#loveArea');
            if (await loveBtn.count() > 0) {
                const initialClasses = await loveBtn.getAttribute('class');
                console.log(`Love button initial classes: ${initialClasses}`);

                await loveBtn.click();
                await page.waitForTimeout(1000);

                const afterClickClasses = await loveBtn.getAttribute('class');
                console.log(`Love button classes after click: ${afterClickClasses}`);

                await page.screenshot({ path: 'corrected_screenshots/05_love_clicked.png', fullPage: true });
            }
        } catch (error) {
            console.log(`Error testing Love button: ${error.message}`);
        }

        // Step 8: Test search functionality
        console.log('Step 8: Testing search functionality...');
        try {
            const queryTextarea = page.locator('#query');
            if (await queryTextarea.count() > 0) {
                // Clear and fill the query
                await queryTextarea.clear();
                await queryTextarea.fill('high ceilings, natural light');
                await page.waitForTimeout(500);

                const searchBtn = page.locator('#searchBtn');
                if (await searchBtn.count() > 0) {
                    // Monitor network requests starting now
                    const requestsBefore = networkRequests.length;

                    console.log('Clicking search button...');
                    await searchBtn.click();

                    // Wait for search to process
                    await page.waitForTimeout(2000);

                    // Check for loading indicator
                    const loadingVisible = await page.locator('#loading').isVisible();
                    console.log(`Loading indicator visible: ${loadingVisible}`);

                    // Wait longer for results
                    await page.waitForTimeout(8000);

                    // Check for results section
                    const resultsVisible = await page.locator('#results').isVisible();
                    console.log(`Results section visible: ${resultsVisible}`);

                    // Check for properties grid
                    const propertiesGrid = await page.locator('#propertiesGrid');
                    const gridVisible = await propertiesGrid.isVisible();
                    const gridContent = await propertiesGrid.innerHTML();
                    console.log(`Properties grid visible: ${gridVisible}`);
                    console.log(`Properties grid content length: ${gridContent.length}`);

                    // Check for no results message
                    const noResultsVisible = await page.locator('#noResults').isVisible();
                    console.log(`No results message visible: ${noResultsVisible}`);

                    // Check for error message
                    const errorVisible = await page.locator('#error').isVisible();
                    const errorMessage = errorVisible ? await page.locator('#errorMessage').textContent() : '';
                    console.log(`Error visible: ${errorVisible}`);
                    if (errorMessage) console.log(`Error message: ${errorMessage}`);

                    // Check network requests made during search
                    const requestsAfter = networkRequests.length;
                    const searchRequests = networkRequests.slice(requestsBefore);
                    console.log(`Network requests during search: ${searchRequests.length}`);

                    searchRequests.forEach((req, i) => {
                        if (req.url.includes('/search') || req.url.includes('/api') || req.url.includes('localhost:4000')) {
                            console.log(`Search Request ${i}: ${req.method} ${req.url}`);
                        }
                    });

                    await page.screenshot({ path: 'corrected_screenshots/06_search_results.png', fullPage: true });
                }
            }
        } catch (error) {
            console.log(`Error testing search: ${error.message}`);
        }

        // Step 9: Check for JavaScript errors and issues
        console.log('Step 9: Analyzing JavaScript errors and console messages...');

        console.log(`Total console messages: ${consoleMessages.length}`);
        consoleMessages.forEach((msg, i) => {
            if (msg.type === 'error') {
                console.log(`JS Error ${i}: ${msg.text}`);
            }
        });

        console.log(`Total JavaScript errors: ${jsErrors.length}`);
        jsErrors.forEach((error, i) => {
            console.log(`Page Error ${i}: ${error.message}`);
        });

        // Step 10: Check CSS and resource loading
        console.log('Step 10: Checking resource loading...');

        const failedRequests = networkResponses.filter(res => res.status >= 400);
        console.log(`Failed requests: ${failedRequests.length}`);
        failedRequests.forEach((res, i) => {
            console.log(`Failed ${i}: ${res.status} ${res.url}`);
        });

        // Check specific CSS files
        const cssRequests = networkResponses.filter(res => res.url.includes('.css'));
        console.log(`CSS files loaded: ${cssRequests.length}`);
        cssRequests.forEach((res, i) => {
            console.log(`CSS ${i}: ${res.status} ${res.url.split('/').pop()}`);
        });

        // Check JavaScript files
        const jsRequests = networkResponses.filter(res => res.url.includes('.js'));
        console.log(`JS files loaded: ${jsRequests.length}`);
        jsRequests.forEach((res, i) => {
            console.log(`JS ${i}: ${res.status} ${res.url.split('/').pop()}`);
        });

        // Final comprehensive screenshot
        await page.screenshot({ path: 'corrected_screenshots/07_final_comprehensive.png', fullPage: true });

        // Generate detailed report
        const report = {
            timestamp: new Date().toISOString(),
            testResults: {
                pageLoaded: true,
                title: title,
                elementsFound: {
                    queryTextarea,
                    searchButton,
                    searchMap,
                    drawAreaButton,
                    likeButton,
                    loveButton
                },
                jsLoading: {
                    mainJsLoaded,
                    leafletLoaded
                },
                mapStatus: {
                    containerExists: mapExists > 0,
                    leafletInitialized: false // Will be set based on evaluation
                },
                networkActivity: {
                    totalRequests: networkRequests.length,
                    totalResponses: networkResponses.length,
                    failedRequests: failedRequests.length,
                    cssFiles: cssRequests.length,
                    jsFiles: jsRequests.length
                }
            },
            issues: {
                consoleErrors: consoleMessages.filter(msg => msg.type === 'error'),
                jsErrors: jsErrors,
                failedRequests: failedRequests,
                resourceIssues: []
            },
            recommendations: []
        };

        // Save detailed report
        fs.writeFileSync('corrected_test_report.json', JSON.stringify(report, null, 2));
        console.log('✓ Detailed test report saved to corrected_test_report.json');

    } catch (error) {
        console.error('Test failed:', error);
        await page.screenshot({ path: 'corrected_screenshots/error_state.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

// Create screenshots directory
if (!fs.existsSync('corrected_screenshots')) {
    fs.mkdirSync('corrected_screenshots');
}

runCorrectedTest().then(() => {
    console.log('=== CORRECTED TEST COMPLETED ===');
}).catch(console.error);