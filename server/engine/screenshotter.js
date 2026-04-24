const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

const screenshotsDir = path.join(__dirname, '../screenshots');

if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
}

const takeScreenshot = async (url, urlId) => {
    let browser = null;

    try {
        browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        const page = await browser.newPage();

        await page.setViewport({ width: 1280, height: 800 });
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        );

        await page.goto(url, {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        const timestamp = Date.now();
        const filename = `${urlId}_${timestamp}.png`;
        const filepath = path.join(screenshotsDir, filename);

        await page.screenshot({
            path: filepath,
            fullPage: true
        });

        return {
            success: true,
            path: `screenshots/${filename}`
        };

    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    } finally {
        if (browser) await browser.close();
    }
};

module.exports = { takeScreenshot };