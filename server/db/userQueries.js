const db = require('./db');

const userQueries = {

    createUser: (name, email, passwordHash) => {
        const stmt = db.prepare(`
            INSERT INTO users (name, email, password_hash)
            VALUES (?, ?, ?)
        `);
        return stmt.run(name, email, passwordHash);
    },

    findByEmail: (email) => {
        return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    },

    findById: (id) => {
        return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    },

    updateResetToken: (email, token, expiry) => {
        return db.prepare(`
            UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?
        `).run(token, expiry, email);
    },

    updatePassword: (email, passwordHash) => {
        return db.prepare(`
            UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expiry = NULL WHERE email = ?
        `).run(passwordHash, email);
    },

    deleteUser: (id) => {
        return db.prepare('DELETE FROM users WHERE id = ?').run(id);
    }
};

module.exports = userQueries;