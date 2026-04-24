const cron = require('node-cron');
const { scrapePage } = require('./scraper');
const { takeScreenshot } = require('./screenshotter');
const { detectChange, generateHash } = require('./diffEngine');
const urlQueries = require('../db/urlQueries');
const changeQueries = require('../db/changeQueries');

const checkUrl = async (url) => {
    console.log(`Checking: ${url.url}`);

    try {
        const scrapeResult = await scrapePage(url.url);

        if (!scrapeResult.success) {
            console.log(`Failed to scrape ${url.url}: ${scrapeResult.error}`);
            return;
        }

        const newContent = scrapeResult.content;
        const lastSnapshot = urlQueries.getLatestSnapshot(url.id);

        if (!lastSnapshot) {
            const screenshotResult = await takeScreenshot(url.url, url.id);
            const screenshotPath = screenshotResult.success ? screenshotResult.path : null;

            urlQueries.addSnapshot(
                url.id,
                generateHash(newContent),
                newContent,
                screenshotPath
            );

            console.log(`First snapshot saved for: ${url.url}`);
            urlQueries.updateLastChecked(url.id);
            return;
        }

        const result = detectChange(lastSnapshot.raw_content, newContent);

        if (result.changed) {
            console.log(`Change detected on: ${url.url}`);

            const screenshotResult = await takeScreenshot(url.url, url.id);
            const screenshotPath = screenshotResult.success ? screenshotResult.path : null;

            const newSnapshot = urlQueries.addSnapshot(
                url.id,
                result.newHash,
                newContent,
                screenshotPath
            );

            changeQueries.addChange(
                url.id,
                lastSnapshot.id,
                newSnapshot.lastInsertRowid,
                JSON.stringify(result.diff)
            );

            console.log(`Change saved for: ${url.url} — ${result.diff.summary}`);
        } else {
            console.log(`No change on: ${url.url}`);
        }

        urlQueries.updateLastChecked(url.id);

    } catch (error) {
        console.error(`Error checking ${url.url}: ${error.message}`);
    }
};

const startScheduler = () => {
    console.log('Scheduler started — checking every minute');

    cron.schedule('* * * * *', async () => {
        const activeUrls = urlQueries.getActiveUrls();

        if (activeUrls.length === 0) return;

        const now = Math.floor(Date.now() / 1000);

        for (const url of activeUrls) {
            const lastChecked = url.last_checked || 0;
            const intervalSeconds = url.check_interval * 60;
            const nextCheck = lastChecked + intervalSeconds;

            if (now >= nextCheck) {
                await checkUrl(url);
            }
        }
    });
};

module.exports = { startScheduler, checkUrl };