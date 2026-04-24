const changeQueries = require('../db/changeQueries');
const urlQueries = require('../db/urlQueries');

const buildScreenshotUrl = (screenshotPath) => {
    if (!screenshotPath) return null;
    const filename = screenshotPath.replace('screenshots/', '').replace('screenshots\\', '');
    return `/screenshots/${filename}`;
};

const getChanges = (req, res) => {
    try {
        const changes = changeQueries.getAllByUser(req.user.id);
        const unread  = changeQueries.getUnreadCount(req.user.id);

        const changesWithUrls = changes.map(c => ({
            ...c,
            old_screenshot_url: buildScreenshotUrl(c.old_screenshot),
            new_screenshot_url: buildScreenshotUrl(c.new_screenshot)
        }));

        console.log('[Changes] Sample screenshot URLs:', {
            old: changesWithUrls[0]?.old_screenshot_url,
            new: changesWithUrls[0]?.new_screenshot_url
        });

        res.json({ changes: changesWithUrls, unreadCount: unread.count });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getHistory = (req, res) => {
    try {
        const url = urlQueries.getById(req.params.urlId);
        if (!url) return res.status(404).json({ error: 'URL not found' });
        if (url.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

        const history = changeQueries.getByUrlId(req.params.urlId);
        const historyWithUrls = history.map(c => ({
            ...c,
            old_screenshot_url: buildScreenshotUrl(c.old_screenshot),
            new_screenshot_url: buildScreenshotUrl(c.new_screenshot)
        }));

        res.json({ history: historyWithUrls });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getScreenshots = (req, res) => {
    try {
        const changes = changeQueries.getByUrlId(req.params.id);
        if (!changes || changes.length === 0) {
            return res.status(404).json({ error: 'No changes found' });
        }
        const change = changes[0];
        res.json({
            oldScreenshot: buildScreenshotUrl(change.old_screenshot),
            newScreenshot: buildScreenshotUrl(change.new_screenshot)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const markAsRead = (req, res) => {
    try {
        changeQueries.markAsRead(req.params.id);
        res.json({ message: 'Marked as read' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getChanges, getHistory, getScreenshots, markAsRead };