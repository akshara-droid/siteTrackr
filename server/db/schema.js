const db = require('./db');

function createTables() {

    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            reset_token TEXT,
            reset_token_expiry INTEGER,
            created_at INTEGER DEFAULT (strftime('%s','now'))
        )
    `);

    db.exec(`
        CREATE TABLE IF NOT EXISTS tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            is_predefined INTEGER DEFAULT 0,
            color TEXT DEFAULT '#378ADD',
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.exec(`
        CREATE TABLE IF NOT EXISTS urls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            url TEXT NOT NULL,
            label TEXT,
            tag_id INTEGER,
            check_interval INTEGER DEFAULT 60,
            status TEXT DEFAULT 'active',
            last_checked INTEGER,
            created_at INTEGER DEFAULT (strftime('%s','now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE SET NULL
        )
    `);

    db.exec(`
        CREATE TABLE IF NOT EXISTS snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url_id INTEGER NOT NULL,
            content_hash TEXT NOT NULL,
            raw_content TEXT,
            screenshot_path TEXT,
            checked_at INTEGER DEFAULT (strftime('%s','now')),
            FOREIGN KEY (url_id) REFERENCES urls(id) ON DELETE CASCADE
        )
    `);

    db.exec(`
        CREATE TABLE IF NOT EXISTS changes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url_id INTEGER NOT NULL,
            old_snapshot_id INTEGER,
            new_snapshot_id INTEGER,
            diff_text TEXT,
            is_read INTEGER DEFAULT 0,
            detected_at INTEGER DEFAULT (strftime('%s','now')),
            FOREIGN KEY (url_id) REFERENCES urls(id) ON DELETE CASCADE,
            FOREIGN KEY (old_snapshot_id) REFERENCES snapshots(id),
            FOREIGN KEY (new_snapshot_id) REFERENCES snapshots(id)
        )
    `);

    db.exec(`
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            dark_mode INTEGER DEFAULT 0,
            default_interval INTEGER DEFAULT 60,
            notif_email INTEGER DEFAULT 1,
            notif_telegram INTEGER DEFAULT 0,
            telegram_chat_id TEXT,
            created_at INTEGER DEFAULT (strftime('%s','now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    console.log('All tables created successfully');
}

module.exports = { createTables };