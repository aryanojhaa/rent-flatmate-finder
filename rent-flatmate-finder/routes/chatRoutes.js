const express = require('express');
const { getMessageHistory } = require('../controllers/chatController');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Retrieve historical messages in an accepted match chat room
router.get('/:matchId/messages', authMiddleware, getMessageHistory);

module.exports = router;
