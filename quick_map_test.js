const { chromium } = require('playwright');

async function quickMapTest() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:4000');
        await page.waitForTimeout(3000);

        console.log('=== QUICK MAP CONTROLS TEST ===');

        // Check if MapControls loaded and is functional
        const testResult = await page.evaluate(() => {
            const app = window.propertySearchApp;
            if (!app || !app.mapControls) {
                return { success: false, error: 'MapControls not found' };
            }

            const mapControls = app.mapControls;

            // Test basic functionality
            try {
                // Test the button state update function
                mapControls.updateButtonStates();

                // Check if buttons exist and have proper handlers
                const drawBtn = document.getElementById('drawPolygon');
                const likeBtn = document.getElementById('likeArea');
                const loveBtn = document.getElementById('loveArea');

                return {
                    success: true,
                    buttonStates: {
                        drawExists: !!drawBtn,
                        likeExists: !!likeBtn,
                        loveExists: !!loveBtn,
                        drawDisabled: drawBtn?.disabled,
                        likeDisabled: likeBtn?.disabled,
                        loveDisabled: loveBtn?.disabled
                    },
                    mapControlsInitialized: true
                };
            } catch (error) {
                return { success: false, error: error.message };
            }
        });

        console.log('Map controls test result:', JSON.stringify(testResult, null, 2));

        // Test clicking buttons and checking visual feedback
        console.log('\nTesting button clicks...');

        // Test Draw button
        await page.click('#drawPolygon');
        await page.waitForTimeout(500);

        // Check if button state changed
        const afterDrawClick = await page.evaluate(() => {
            const drawBtn = document.getElementById('drawPolygon');
            return {
                hasActiveClass: drawBtn?.classList.contains('active'),
                text: drawBtn?.textContent?.trim()
            };
        });

        console.log('After draw click:', afterDrawClick);

        // Try to click Like button (should show warning since no area selected)
        await page.click('#likeArea');
        await page.waitForTimeout(500);

        // Try to click Love button (should show warning since no area selected)
        await page.click('#loveArea');
        await page.waitForTimeout(500);

        // Check for any message elements that might have appeared
        const messages = await page.evaluate(() => {
            const messageElements = document.querySelectorAll('.map-message, .drawing-instruction');
            return Array.from(messageElements).map(el => ({
                className: el.className,
                text: el.textContent?.trim(),
                visible: el.offsetParent !== null
            }));
        });

        console.log('Message elements:', messages);

        await page.screenshot({ path: 'quick_map_test.png', fullPage: true });

        console.log('\n✅ Map controls test completed successfully');

    } catch (error) {
        console.error('❌ Test error:', error);
        await page.screenshot({ path: 'quick_map_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

quickMapTest().catch(console.error);