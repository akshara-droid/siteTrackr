const db = require('./db');

function seedPredefinedTags(userId) {
    const tags = [
        { name: 'Products', color: '#1D9E75' },
        { name: 'Jobs',     color: '#378ADD' },
        { name: 'News',     color: '#EF9F27' },
        { name: 'Blogs',    color: '#D4537E' },
    ];

    const stmt = db.prepare(`
        INSERT INTO tags (user_id, name, is_predefined, color)
        VALUES (?, ?, 1, ?)
    `);

    tags.forEach(tag => stmt.run(userId, tag.name, tag.color));
    console.log(`Predefined tags seeded for user ${userId}`);
}

module.exports = { seedPredefinedTags };