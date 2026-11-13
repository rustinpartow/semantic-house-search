const { chromium } = require('playwright');

async function testButtonFunctionality() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Monitor console and errors
    const logs = [];
    page.on('console', msg => {
        logs.push({ type: msg.type(), text: msg.text() });
        console.log(`Console ${msg.type()}: ${msg.text()}`);
    });

    page.on('pageerror', error => {
        logs.push({ type: 'pageerror', text: error.message });
        console.log(`Page Error: ${error.message}`);
    });

    try {
        await page.goto('http://localhost:4000');
        await page.waitForTimeout(5000); // Let everything load

        // Test 1: Check if button event listeners are attached
        console.log('\n=== TESTING BUTTON EVENT LISTENERS ===');

        const buttonTests = await page.evaluate(() => {
            const results = {};

            // Test Draw Area button
            const drawBtn = document.getElementById('drawPolygon');
            results.drawButton = {
                exists: !!drawBtn,
                hasClickHandler: drawBtn && !!drawBtn.onclick,
                eventListeners: drawBtn ? getEventListeners(drawBtn) : null
            };

            // Test Like button
            const likeBtn = document.getElementById('likeArea');
            results.likeButton = {
                exists: !!likeBtn,
                hasClickHandler: likeBtn && !!likeBtn.onclick,
                eventListeners: likeBtn ? getEventListeners(likeBtn) : null
            };

            // Test Love button
            const loveBtn = document.getElementById('loveArea');
            results.loveButton = {
                exists: !!loveBtn,
                hasClickHandler: loveBtn && !!loveBtn.onclick,
                eventListeners: loveBtn ? getEventListeners(loveBtn) : null
            };

            // Check if main app is loaded
            results.appState = {
                propertySearchApp: !!window.propertySearchApp,
                leafletLoaded: !!window.L,
                mainJsLoaded: typeof window.PropertySearchApp !== 'undefined'
            };

            return results;
        });

        console.log('Button test results:', JSON.stringify(buttonTests, null, 2));

        // Test 2: Try to manually add event listeners and test
        console.log('\n=== MANUALLY TESTING BUTTON CLICKS ===');

        await page.evaluate(() => {
            // Add manual click handlers to test
            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            if (drawBtn) {
                drawBtn.addEventListener('click', () => {
                    console.log('Draw button clicked manually!');
                    drawBtn.style.background = 'red';
                });
            }

            if (likeBtn) {
                likeBtn.addEventListener('click', () => {
                    console.log('Like button clicked manually!');
                    likeBtn.style.background = 'green';
                });
            }

            if (loveBtn) {
                loveBtn.addEventListener('click', () => {
                    console.log('Love button clicked manually!');
                    loveBtn.style.background = 'blue';
                });
            }
        });

        // Click the buttons
        await page.click('#drawPolygon');
        await page.waitForTimeout(1000);
        await page.click('#likeArea');
        await page.waitForTimeout(1000);
        await page.click('#loveArea');
        await page.waitForTimeout(1000);

        await page.screenshot({ path: 'debug_buttons_clicked.png' });

        // Test 3: Search functionality deep dive
        console.log('\n=== TESTING SEARCH FUNCTIONALITY ===');

        // Fill the search form
        await page.fill('#query', 'high ceilings, natural light');

        // Monitor network requests
        const requests = [];
        page.on('request', req => {
            if (req.url().includes('/api/properties')) {
                requests.push({
                    url: req.url(),
                    method: req.method(),
                    postData: req.postData()
                });
            }
        });

        // Submit search
        await page.click('#searchBtn');

        // Wait for search to complete
        await page.waitForTimeout(10000);

        // Check what happened
        const searchResults = await page.evaluate(() => {
            return {
                loadingVisible: document.getElementById('loading').style.display,
                resultsVisible: document.getElementById('results').style.display,
                resultsContent: document.getElementById('results').innerHTML.length,
                errorVisible: document.getElementById('error').style.display,
                noResultsVisible: document.getElementById('noResults').style.display
            };
        });

        console.log('Search results:', searchResults);
        console.log('API requests made:', requests);

        await page.screenshot({ path: 'debug_search_complete.png', fullPage: true });

        // Test 4: Check if modules are loading correctly
        console.log('\n=== CHECKING MODULE LOADING ===');

        const moduleStatus = await page.evaluate(() => {
            return {
                searchFormExists: !!window.propertySearchApp?.searchForm,
                mapServiceExists: !!window.propertySearchApp?.mapService,
                apiServiceExists: !!window.propertySearchApp?.apiService,
                eventBusExists: !!window.propertySearchApp?.eventBus
            };
        });

        console.log('Module status:', moduleStatus);

    } catch (error) {
        console.error('Test failed:', error);
        await page.screenshot({ path: 'debug_error.png', fullPage: true });
    } finally {
        await browser.close();
    }

    return logs;
}

testButtonFunctionality().then(logs => {
    console.log('\n=== TEST COMPLETE ===');
    console.log('Total console messages:', logs.length);
}).catch(console.error);