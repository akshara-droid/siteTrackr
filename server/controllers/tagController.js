const db = require('../db/db');

const getTags = (req, res) => {
    try {
        const tags = db.prepare(`
            SELECT * FROM tags WHERE user_id = ? ORDER BY is_predefined DESC, name ASC
        `).all(req.user.id);

        res.json({ tags });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const createTag = (req, res) => {
    try {
        const { name, color } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Tag name is required' });
        }

        const existing = db.prepare(`
            SELECT * FROM tags WHERE user_id = ? AND name = ?
        `).get(req.user.id, name);

        if (existing) {
            return res.status(400).json({ error: 'Tag with this name already exists' });
        }

        const result = db.prepare(`
            INSERT INTO tags (user_id, name, is_predefined, color)
            VALUES (?, ?, 0, ?)
        `).run(req.user.id, name, color || '#888780');

        res.status(201).json({
            message: 'Tag created successfully',
            tagId: result.lastInsertRowid
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const deleteTag = (req, res) => {
    try {
        const tag = db.prepare('SELECT * FROM tags WHERE id = ?').get(req.params.id);

        if (!tag) {
            return res.status(404).json({ error: 'Tag not found' });
        }

        if (tag.user_id !== req.user.id) {
            return res.status(403).json({ error: 'Not authorized' });
        }

        if (tag.is_predefined) {
            return res.status(400).json({ error: 'Cannot delete predefined tags' });
        }

        db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
        res.json({ message: 'Tag deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { getTags, createTag, deleteTag };