const express = require('express');
const router = express.Router();
const {
    getSettings,
    updateSettings,
    updateProfile
} = require('../controllers/settingsController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getSettings);
router.patch('/update', protect, updateSettings);
router.patch('/profile', protect, updateProfile);

module.exports = router;