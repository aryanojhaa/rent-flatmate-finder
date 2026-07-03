const express = require('express');
const { upsertProfile, getMyProfile } = require('../controllers/profileController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Tenant only can update/create profiles
router.post('/', authMiddleware, roleMiddleware(['tenant']), upsertProfile);

// Get tenant profile (Tenant only)
router.get('/me', authMiddleware, roleMiddleware(['tenant']), getMyProfile);

module.exports = router;
