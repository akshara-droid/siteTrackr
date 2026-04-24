const Database = require('better-sqlite3');
const path = require('path');
const config = require('../config');

const db = new Database(path.resolve(config.dbPath), {
    verbose: config.nodeEnv === 'development' ? console.log : null
});

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

console.log('Database connected successfully');

module.exports = db;