const { chromium } = require('playwright');

async function testMapControls() {
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
        await page.goto('http://localhost:4000');
        await page.waitForTimeout(5000);

        console.log('=== MAP CONTROLS TEST ===');

        // Check if MapControls loaded successfully
        const appInfo = await page.evaluate(() => {
            return {
                appExists: !!window.propertySearchApp,
                mapControlsExists: !!window.propertySearchApp?.mapControls,
                errors: window.errors || 'none'
            };
        });

        console.log('App initialization:', JSON.stringify(appInfo, null, 2));

        // Check console for errors
        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.log('Console error:', msg.text());
            }
        });

        // Test button existence and state
        const buttonStates = await page.evaluate(() => {
            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            return {
                drawButton: {
                    exists: !!drawBtn,
                    disabled: drawBtn?.disabled,
                    classes: drawBtn?.className,
                    text: drawBtn?.textContent?.trim()
                },
                likeButton: {
                    exists: !!likeBtn,
                    disabled: likeBtn?.disabled,
                    classes: likeBtn?.className,
                    text: likeBtn?.textContent?.trim()
                },
                loveButton: {
                    exists: !!loveBtn,
                    disabled: loveBtn?.disabled,
                    classes: loveBtn?.className,
                    text: loveBtn?.textContent?.trim()
                }
            };
        });

        console.log('Button states:', JSON.stringify(buttonStates, null, 2));

        // Test clicking the Draw button
        console.log('Testing Draw button functionality...');

        // Add test listeners to detect if MapControls is working
        await page.evaluate(() => {
            window.testResults = {
                drawClicked: false,
                mapControlsWorking: false
            };

            // Override console.log to capture MapControls messages
            const originalLog = console.log;
            console.log = function(...args) {
                if (args[0] && args[0].includes('MapControls')) {
                    window.testResults.mapControlsWorking = true;
                }
                return originalLog.apply(console, args);
            };
        });

        await page.click('#drawPolygon');
        await page.waitForTimeout(2000);

        // Check if anything happened
        const testResults = await page.evaluate(() => window.testResults);
        console.log('Test results after draw click:', testResults);

        // Test Like and Love buttons
        console.log('Testing Like button...');
        await page.click('#likeArea');
        await page.waitForTimeout(1000);

        console.log('Testing Love button...');
        await page.click('#loveArea');
        await page.waitForTimeout(1000);

        // Check final button states
        const finalStates = await page.evaluate(() => {
            const drawBtn = document.getElementById('drawPolygon');
            const likeBtn = document.getElementById('likeArea');
            const loveBtn = document.getElementById('loveArea');

            return {
                drawActive: drawBtn?.classList.contains('active'),
                likeActive: likeBtn?.classList.contains('active'),
                loveActive: loveBtn?.classList.contains('active')
            };
        });

        console.log('Final button states:', finalStates);

        await page.screenshot({ path: 'map_controls_test.png', fullPage: true });

    } catch (error) {
        console.error('Test error:', error);
        await page.screenshot({ path: 'map_controls_error.png', fullPage: true });
    } finally {
        await browser.close();
    }
}

testMapControls().catch(console.error);