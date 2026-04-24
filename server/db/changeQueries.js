const db = require('./db');

const changeQueries = {

    addChange: (urlId, oldSnapshotId, newSnapshotId, diffText) => {
        return db.prepare(`
            INSERT INTO changes (url_id, old_snapshot_id, new_snapshot_id, diff_text)
            VALUES (?, ?, ?, ?)
        `).run(urlId, oldSnapshotId, newSnapshotId, diffText);
    },

    getAllByUser: (userId) => {
        return db.prepare(`
            SELECT changes.*, urls.url, urls.label,
                   tags.name as tag_name, tags.color as tag_color,
                   s1.screenshot_path as old_screenshot,
                   s2.screenshot_path as new_screenshot
            FROM changes
            JOIN urls ON changes.url_id = urls.id
            LEFT JOIN tags ON urls.tag_id = tags.id
            LEFT JOIN snapshots s1 ON changes.old_snapshot_id = s1.id
            LEFT JOIN snapshots s2 ON changes.new_snapshot_id = s2.id
            WHERE urls.user_id = ?
            ORDER BY changes.detected_at DESC
        `).all(userId);
    },

    getByUrlId: (urlId) => {
        return db.prepare(`
            SELECT changes.*,
                   s1.screenshot_path as old_screenshot,
                   s2.screenshot_path as new_screenshot
            FROM changes
            LEFT JOIN snapshots s1 ON changes.old_snapshot_id = s1.id
            LEFT JOIN snapshots s2 ON changes.new_snapshot_id = s2.id
            WHERE changes.url_id = ?
            ORDER BY changes.detected_at DESC
        `).all(urlId);
    },

    markAsRead: (id) => {
        return db.prepare('UPDATE changes SET is_read = 1 WHERE id = ?').run(id);
    },

    getUnreadCount: (userId) => {
        return db.prepare(`
            SELECT COUNT(*) as count FROM changes
            JOIN urls ON changes.url_id = urls.id
            WHERE urls.user_id = ? AND changes.is_read = 0
        `).get(userId);
    }
};

module.exports = changeQueries;