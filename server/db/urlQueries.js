const db = require('./db');

const urlQueries = {

    addUrl: (userId, url, label, tagId, checkInterval) => {
        return db.prepare(`
            INSERT INTO urls (user_id, url, label, tag_id, check_interval)
            VALUES (?, ?, ?, ?, ?)
        `).run(userId, url, label, tagId, checkInterval);
    },

    getAllByUser: (userId) => {
        return db.prepare(`
            SELECT urls.*, tags.name as tag_name, tags.color as tag_color
            FROM urls
            LEFT JOIN tags ON urls.tag_id = tags.id
            WHERE urls.user_id = ?
            ORDER BY urls.created_at DESC
        `).all(userId);
    },

    getById: (id) => {
        return db.prepare('SELECT * FROM urls WHERE id = ?').get(id);
    },

    getActiveUrls: () => {
        return db.prepare("SELECT * FROM urls WHERE status = 'active'").all();
    },

    updateStatus: (id, status) => {
        return db.prepare('UPDATE urls SET status = ? WHERE id = ?').run(status, id);
    },

    updateInterval: (id, interval) => {
        return db.prepare('UPDATE urls SET check_interval = ? WHERE id = ?').run(interval, id);
    },

    updateLastChecked: (id) => {
        return db.prepare(`
            UPDATE urls SET last_checked = strftime('%s','now') WHERE id = ?
        `).run(id);
    },

    deleteUrl: (id) => {
        return db.prepare('DELETE FROM urls WHERE id = ?').run(id);
    },

    addSnapshot: (urlId, contentHash, rawContent, screenshotPath) => {
        return db.prepare(`
            INSERT INTO snapshots (url_id, content_hash, raw_content, screenshot_path)
            VALUES (?, ?, ?, ?)
        `).run(urlId, contentHash, rawContent, screenshotPath);
    },

    getLatestSnapshot: (urlId) => {
        return db.prepare(`
            SELECT * FROM snapshots WHERE url_id = ? ORDER BY checked_at DESC LIMIT 1
        `).get(urlId);
    }
};

module.exports = urlQueries;