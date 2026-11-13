const { chromium } = require('playwright');

async function debugApp() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Capture console messages and errors
    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.log('❌ Console ERROR:', msg.text());
        } else if (msg.type() === 'warning') {
            console.log('⚠️  Console WARNING:', msg.text());
        } else {
            console.log('📝 Console LOG:', msg.text());
        }
    });

    page.on('pageerror', error => {
        console.log('💥 PAGE ERROR:', error.message);
    });

    try {
        console.log('=== DEBUGGING APP ===');
        console.log('Going to http://localhost:4000...');

        await page.goto('http://localhost:4000');
        await page.waitForTimeout(5000);

        // Check what actually loaded
        const loadStatus = await page.evaluate(() => {
            return {
                title: document.title,
                hasLeaflet: !!window.L,
                hasPropertySearchApp: !!window.propertySearchApp,
                hasMapControls: !!window.propertySearchApp?.mapControls,
                searchMapExists: !!document.getElementById('searchMap'),
                drawButtonExists: !!document.getElementById('drawPolygon'),
                likeButtonExists: !!document.getElementById('likeArea'),
                loveButtonExists: !!document.getElementById('loveArea'),
                bodyContent: document.body.innerHTML.substring(0, 500) + '...'
            };
        });

        console.log('Load status:', JSON.stringify(loadStatus, null, 2));

        // Check for specific errors
        const errors = await page.evaluate(() => {
            const errors = [];

            // Check if modules loaded
            if (!window.propertySearchApp) {
                errors.push('PropertySearchApp not initialized');
            }

            if (!window.L) {
                errors.push('Leaflet (L) not loaded');
            }

            // Check map container
            const mapContainer = document.getElementById('searchMap');
            if (!mapContainer) {
                errors.push('searchMap container not found');
            }

            return errors;
        });

        if (errors.length > 0) {
            console.log('❌ ERRORS FOUND:');
            errors.forEach(error => console.log('  -', error));
        }

        // Test button functionality
        console.log('\n=== TESTING BUTTONS ===');

        const buttonTest = await page.evaluate(() => {
            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            const results = {
                drawButton: {
                    exists: !!drawBtn,
                    text: drawBtn?.textContent?.trim(),
                    disabled: drawBtn?.disabled,
                    classes: drawBtn?.className
                },
                likeButton: {
                    exists: !!likeBtn,
                    text: likeBtn?.textContent?.trim(),
                    disabled: likeBtn?.disabled,
                    classes: likeBtn?.className
                },
                loveButton: {
                    exists: !!loveBtn,
                    text: loveBtn?.textContent?.trim(),
                    disabled: loveBtn?.disabled,
                    classes: loveBtn?.className
                }
            };

            return results;
        });

        console.log('Button test results:', JSON.stringify(buttonTest, null, 2));

        // Try clicking the draw button
        if (buttonTest.drawButton.exists) {
            console.log('\n=== TESTING DRAW BUTTON CLICK ===');

            await page.click('#drawPolygon');
            await page.waitForTimeout(1000);

            const afterClick = await page.evaluate(() => {
                const drawBtn = document.getElementById('drawPolygon');
                return {
                    text: drawBtn?.textContent?.trim(),
                    classes: drawBtn?.className,
                    hasActiveClass: drawBtn?.classList.contains('active')
                };
            });

            console.log('After draw button click:', afterClick);

            if (afterClick.text === 'Stop Drawing') {
                console.log('✅ Draw button is working correctly!');
            } else {
                console.log('❌ Draw button click did not work as expected');
            }
        }

        // Test search functionality
        console.log('\n=== TESTING SEARCH ===');

        await page.fill('#query', 'test search');
        await page.click('#searchBtn');

        console.log('Search initiated, waiting for response...');
        await page.waitForTimeout(3000);

        const searchResults = await page.evaluate(() => {
            const loading = document.getElementById('loading');
            const results = document.getElementById('results');
            const error = document.getElementById('error');

            return {
                loadingVisible: loading?.style.display !== 'none',
                resultsVisible: results?.style.display !== 'none',
                errorVisible: error?.style.display !== 'none',
                resultsContent: results?.innerHTML?.substring(0, 200) + '...'
            };
        });

        console.log('Search results:', searchResults);

        await page.screenshot({ path: 'debug_app_screenshot.png', fullPage: true });
        console.log('Screenshot saved as debug_app_screenshot.png');

    } catch (error) {
        console.error('❌ Test error:', error);
        await page.screenshot({ path: 'debug_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

debugApp().catch(console.error);