const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const {
    getChanges,
    getHistory,
    getScreenshots,
    markAsRead
} = require('../controllers/changeController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getChanges);
router.get('/history/:urlId', protect, getHistory);
router.get('/:id/screenshots', protect, getScreenshots);
router.patch('/:id/read', protect, markAsRead);

router.get('/screenshot-file', protect, (req, res) => {
    const { filePath } = req.query;
    if (!filePath) {
        return res.status(400).json({ error: 'No file path provided' });
    }
    const safePath = path.basename(filePath);
    const fullPath = path.join(__dirname, '../screenshots', safePath);
    if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: 'Screenshot not found' });
    }
    res.sendFile(fullPath);
});

module.exports = router;