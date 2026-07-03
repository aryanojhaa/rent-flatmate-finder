const express = require('express');
const { createListing, getListings, fillListing } = require('../controllers/listingController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Owner only creates listings
router.post('/', authMiddleware, roleMiddleware(['owner']), createListing);

// Search listings (Public/Tenant)
router.get('/', getListings);

// Owner only updates/fills their own listing
router.put('/:id/fill', authMiddleware, roleMiddleware(['owner']), fillListing);

module.exports = router;
