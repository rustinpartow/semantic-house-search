const { chromium } = require('playwright');

async function simpleButtonTest() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:4000');
        await page.waitForTimeout(5000);

        console.log('=== BUTTON FUNCTIONALITY TEST ===');

        // Test button existence and properties
        const buttonInfo = await page.evaluate(() => {
            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            return {
                drawButton: {
                    exists: !!drawBtn,
                    classes: drawBtn?.className,
                    disabled: drawBtn?.disabled,
                    style: drawBtn?.style.cssText
                },
                likeButton: {
                    exists: !!likeBtn,
                    classes: likeBtn?.className,
                    disabled: likeBtn?.disabled,
                    style: likeBtn?.style.cssText
                },
                loveButton: {
                    exists: !!loveBtn,
                    classes: loveBtn?.className,
                    disabled: loveBtn?.disabled,
                    style: loveBtn?.style.cssText
                },
                appLoaded: !!window.propertySearchApp
            };
        });

        console.log('Button info:', JSON.stringify(buttonInfo, null, 2));

        // Add test handlers
        await page.evaluate(() => {
            window.testResults = { drawClicked: false, likeClicked: false, loveClicked: false };

            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            if (drawBtn) {
                drawBtn.addEventListener('click', () => {
                    console.log('DRAW BUTTON CLICKED!');
                    window.testResults.drawClicked = true;
                    drawBtn.style.border = '3px solid red';
                });
            }

            if (likeBtn) {
                likeBtn.addEventListener('click', () => {
                    console.log('LIKE BUTTON CLICKED!');
                    window.testResults.likeClicked = true;
                    likeBtn.style.border = '3px solid green';
                });
            }

            if (loveBtn) {
                loveBtn.addEventListener('click', () => {
                    console.log('LOVE BUTTON CLICKED!');
                    window.testResults.loveClicked = true;
                    loveBtn.style.border = '3px solid blue';
                });
            }
        });

        // Test clicks
        console.log('Testing Draw button...');
        await page.click('#drawPolygon');
        await page.waitForTimeout(1000);

        console.log('Testing Like button...');
        await page.click('#likeArea');
        await page.waitForTimeout(1000);

        console.log('Testing Love button...');
        await page.click('#loveArea');
        await page.waitForTimeout(1000);

        // Check results
        const clickResults = await page.evaluate(() => window.testResults);
        console.log('Click test results:', clickResults);

        await page.screenshot({ path: 'button_test_results.png', fullPage: true });

        // Now test search
        console.log('\n=== SEARCH TEST ===');

        await page.fill('#query', 'high ceilings, natural light');

        // Monitor the search
        let searchResponse = null;
        page.on('response', response => {
            if (response.url().includes('/api/properties')) {
                response.json().then(data => {
                    searchResponse = data;
                    console.log('Search API response received:', data.success ? 'SUCCESS' : 'FAILED');
                    console.log('Properties found:', data.properties?.length || 0);
                });
            }
        });

        await page.click('#searchBtn');
        console.log('Search button clicked, waiting for response...');

        // Wait for search response
        await page.waitForTimeout(8000);

        // Check UI state after search
        const uiState = await page.evaluate(() => {
            const loading = document.getElementById('loading');
            const results = document.getElementById('results');
            const error = document.getElementById('error');
            const noResults = document.getElementById('noResults');
            const propertiesGrid = document.getElementById('propertiesGrid');

            return {
                loading: {
                    display: loading?.style.display,
                    classes: loading?.className,
                    visible: loading?.offsetParent !== null
                },
                results: {
                    display: results?.style.display,
                    classes: results?.className,
                    visible: results?.offsetParent !== null,
                    innerHTML: results?.innerHTML?.substring(0, 200) + '...'
                },
                error: {
                    display: error?.style.display,
                    visible: error?.offsetParent !== null
                },
                noResults: {
                    display: noResults?.style.display,
                    visible: noResults?.offsetParent !== null
                },
                propertiesGrid: {
                    innerHTML: propertiesGrid?.innerHTML?.length || 0
                }
            };
        });

        console.log('UI state after search:', JSON.stringify(uiState, null, 2));

        await page.screenshot({ path: 'search_test_final.png', fullPage: true });

    } catch (error) {
        console.error('Test error:', error);
        await page.screenshot({ path: 'test_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

simpleButtonTest().catch(console.error);