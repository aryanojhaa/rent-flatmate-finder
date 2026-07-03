const jwt = require('jsonwebtoken');
const Listing = require('../models/Listing');

// Create a new listing (Owner only)
const createListing = async (req, res) => {
  try {
    const { location, rent, availableFrom, roomType, furnishStatus } = req.body;

    if (!location || rent === undefined || !availableFrom || !roomType || !furnishStatus) {
      return res.status(400).json({ message: 'All fields are required (location, rent, availableFrom, roomType, furnishStatus)' });
    }

    const listing = new Listing({
      ownerId: req.user.id,
      location,
      rent,
      availableFrom,
      roomType,
      furnishStatus,
    });

    await listing.save();

    res.status(201).json({
      message: 'Listing created successfully',
      listing,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error while creating listing', error: error.message });
  }
};

// Get listings (Public/Tenant, filterable by location and budget range, hides filled ones)
const getListings = async (req, res) => {
  try {
    const { location, budgetMin, budgetMax, ownerId } = req.query;

    const query = {};
    if (ownerId) {
      query.ownerId = ownerId;
    } else {
      query.isFilled = false;
    }

    // Filter by location (case-insensitive substring match)
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Filter by budget range on rent
    if (budgetMin !== undefined || budgetMax !== undefined) {
      query.rent = {};
      if (budgetMin !== undefined) {
        query.rent.$gte = Number(budgetMin);
      }
      if (budgetMax !== undefined) {
        query.rent.$lte = Number(budgetMax);
      }
    }

    const listings = await Listing.find(query)
      .populate('ownerId', 'name email role')
      .sort({ createdAt: -1 });

    // Try to attach compatibility scores if user is logged in as a tenant
    let tenantProfile = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_super_secret_jwt_key_here');
        if (decoded.role === 'tenant') {
          const TenantProfile = require('../models/TenantProfile');
          tenantProfile = await TenantProfile.findOne({ tenantId: decoded.id });
        }
      } catch (err) {
        // Token verification failed or not a tenant; ignore and skip scores
      }
    }

    let results = listings;
    if (tenantProfile) {
      const { calculateCompatibility } = require('../services/aiService');
      results = await Promise.all(
        listings.map(async (listing) => {
          try {
            const scoreDoc = await calculateCompatibility(tenantProfile, listing);
            return {
              ...listing.toObject(),
              compatibility: {
                score: scoreDoc.score,
                explanation: scoreDoc.explanation,
              },
            };
          } catch (err) {
            console.error(`[Listing Controller] Score calculation failed for listing ${listing._id}:`, err.message);
            return listing.toObject();
          }
        })
      );
    }

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ message: 'Server error while retrieving listings', error: error.message });
  }
};

// Mark listing as filled (Owner only)
const fillListing = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Authorization check: only the owner of this listing can mark it as filled
    if (listing.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: You do not own this listing' });
    }

    listing.isFilled = true;
    await listing.save();

    res.status(200).json({
      message: 'Listing marked as filled',
      listing,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error while marking listing as filled', error: error.message });
  }
};

module.exports = {
  createListing,
  getListings,
  fillListing,
};
