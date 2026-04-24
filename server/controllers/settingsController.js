const db = require('../db/db');

const getSettings = (req, res) => {
    try {
        let settings = db.prepare(`
            SELECT * FROM settings WHERE user_id = ?
        `).get(req.user.id);

        if (!settings) {
            db.prepare(`
                INSERT INTO settings (user_id) VALUES (?)
            `).run(req.user.id);

            settings = db.prepare(`
                SELECT * FROM settings WHERE user_id = ?
            `).get(req.user.id);
        }

        res.json({ settings });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateSettings = (req, res) => {
    try {
        const {
            dark_mode,
            default_interval,
            notif_email,
            notif_telegram,
            telegram_chat_id
        } = req.body;

        db.prepare(`
            INSERT INTO settings (user_id, dark_mode, default_interval, notif_email, notif_telegram, telegram_chat_id)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                dark_mode = excluded.dark_mode,
                default_interval = excluded.default_interval,
                notif_email = excluded.notif_email,
                notif_telegram = excluded.notif_telegram,
                telegram_chat_id = excluded.telegram_chat_id
        `).run(
            req.user.id,
            dark_mode ?? 0,
            default_interval ?? 60,
            notif_email ?? 1,
            notif_telegram ?? 0,
            telegram_chat_id ?? null
        );

        res.json({ message: 'Settings updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateProfile = (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, req.user.id);
        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getSettings, updateSettings, updateProfile };