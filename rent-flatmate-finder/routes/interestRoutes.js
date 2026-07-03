const express = require('express');
const { createInterest, updateInterestStatus, getInterests, getInterestById } = require('../controllers/interestController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get list of interests (for user's dashboard)
router.get('/', authMiddleware, getInterests);

// Get specific interest request by ID
router.get('/:id', authMiddleware, getInterestById);

// Tenant only sends interest requests
router.post('/', authMiddleware, roleMiddleware(['tenant']), createInterest);

// Owner only updates status (accept/decline)
router.put('/:id', authMiddleware, roleMiddleware(['owner']), updateInterestStatus);

module.exports = router;
