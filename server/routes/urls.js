const express = require('express');
const router = express.Router();
const {
    getUrls,
    addUrl,
    deleteUrl,
    togglePause,
    updateInterval
} = require('../controllers/urlController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getUrls);
router.post('/add', protect, addUrl);
router.delete('/:id', protect, deleteUrl);
router.patch('/:id/pause', protect, togglePause);
router.patch('/:id/interval', protect, updateInterval);

module.exports = router;