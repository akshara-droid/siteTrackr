const urlQueries = require('../db/urlQueries');

const getUrls = (req, res) => {
    try {
        const urls = urlQueries.getAllByUser(req.user.id);
        res.json({ urls });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const addUrl = (req, res) => {
    try {
        const { url, label, tagId, checkInterval } = req.body;

        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        const result = urlQueries.addUrl(
            req.user.id,
            url,
            label || url,
            tagId || null,
            checkInterval || 60
        );

        res.status(201).json({
            message: 'URL added successfully',
            urlId: result.lastInsertRowid
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const deleteUrl = (req, res) => {
    try {
        const url = urlQueries.getById(req.params.id);

        if (!url) {
            return res.status(404).json({ error: 'URL not found' });
        }

        if (url.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized' });
        }

        urlQueries.deleteUrl(req.params.id);
        res.json({ message: 'URL deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const togglePause = (req, res) => {
    try {
        const url = urlQueries.getById(req.params.id);

        if (!url) {
            return res.status(404).json({ error: 'URL not found' });
        }

        if (url.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized' });
        }

        const newStatus = url.status === 'active' ? 'paused' : 'active';
        urlQueries.updateStatus(req.params.id, newStatus);

        res.json({
            message: `URL ${newStatus === 'active' ? 'resumed' : 'paused'} successfully`,
            status: newStatus
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateInterval = (req, res) => {
    try {
        const { interval } = req.body;
        const url = urlQueries.getById(req.params.id);

        if (!url) {
            return res.status(404).json({ error: 'URL not found' });
        }

        if (url.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized' });
        }

        urlQueries.updateInterval(req.params.id, interval);
        res.json({ message: 'Interval updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getUrls, addUrl, deleteUrl, togglePause, updateInterval };