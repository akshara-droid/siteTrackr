const express = require('express');
const router = express.Router();
const { getTags, createTag, deleteTag } = require('../controllers/tagController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getTags);
router.post('/create', protect, createTag);
router.delete('/:id', protect, deleteTag);

module.exports = router;