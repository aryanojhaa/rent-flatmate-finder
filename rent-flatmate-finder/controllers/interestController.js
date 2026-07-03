const InterestRequest = require('../models/InterestRequest');
const Listing = require('../models/Listing');
const TenantProfile = require('../models/TenantProfile');
const User = require('../models/User');
const { calculateCompatibility } = require('../services/aiService');
const { sendHighCompatibilityEmail, sendInterestStatusEmail } = require('../services/emailService');

// Create Interest Request (Tenant only)
const createInterest = async (req, res) => {
  try {
    const { listingId } = req.body;

    if (!listingId) {
      return res.status(400).json({ message: 'listingId is required' });
    }

    // 1. Fetch listing and verify
    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.isFilled) {
      return res.status(400).json({ message: 'This listing has already been filled' });
    }

    // 2. Fetch tenant profile (required for AI score)
    const tenantProfile = await TenantProfile.findOne({ tenantId: req.user.id });
    if (!tenantProfile) {
      return res.status(400).json({ message: 'Please create your Tenant Profile before expressing interest in listings.' });
    }

    // 3. Prevent duplicate interest requests
    let interest = await InterestRequest.findOne({ tenantId: req.user.id, listingId });
    if (interest) {
      return res.status(400).json({ message: 'You have already sent an interest request for this listing.' });
    }

    // 4. Calculate or fetch compatibility score
    const scoreDoc = await calculateCompatibility(tenantProfile, listing);

    // 5. Create Interest Request
    interest = new InterestRequest({
      tenantId: req.user.id,
      listingId,
      status: 'pending',
    });

    await interest.save();

    // 6. Trigger 1: If CompatibilityScore > 80, fire off an async email to the Listing Owner.
    // Note: Do not await this call to keep the API flow non-blocking.
    if (scoreDoc.score > 80) {
      User.findById(listing.ownerId)
        .then((owner) => {
          if (owner) {
            sendHighCompatibilityEmail(
              owner.email,
              owner.name,
              req.user.name,
              listing.location,
              scoreDoc.score
            );
          }
        })
        .catch((err) => console.error('[Interest Controller] Failed to retrieve listing owner for email:', err.message));
    }

    res.status(201).json({
      message: 'Interest request sent successfully',
      interest,
      compatibility: {
        score: scoreDoc.score,
        explanation: scoreDoc.explanation,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error while sending interest request', error: error.message });
  }
};

// Accept or Decline Interest Request (Owner only)
const updateInterestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'Status is required and must be either "accepted" or "declined"' });
    }

    // 1. Fetch interest request along with listing and tenant details
    const interest = await InterestRequest.findById(id)
      .populate('listingId')
      .populate('tenantId', 'name email');

    if (!interest) {
      return res.status(404).json({ message: 'Interest request not found' });
    }

    // 2. Authorization check: authenticated user must be the listing owner
    if (interest.listingId.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden: You do not own the listing associated with this request' });
    }

    // 3. Update status
    interest.status = status;
    await interest.save();

    // 4. Trigger 2: When Owner updates InterestRequest to 'accepted' or 'declined', fire off async email to Tenant.
    // Note: Do not await this call to keep the API flow non-blocking.
    sendInterestStatusEmail(
      interest.tenantId.email,
      interest.tenantId.name,
      interest.listingId.location,
      status
    );

    res.status(200).json({
      message: `Interest request ${status} successfully`,
      interest,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error while updating interest request status', error: error.message });
  }
};

// Fetch interest requests sent by/received by current user
const getInterests = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'tenant') {
      query.tenantId = req.user.id;
    } else if (req.user.role === 'owner') {
      // Find listings owned by this owner
      const listings = await Listing.find({ ownerId: req.user.id });
      const listingIds = listings.map(l => l._id);
      query.listingId = { $in: listingIds };
    }

    const interests = await InterestRequest.find(query)
      .populate('tenantId', 'name email')
      .populate('listingId')
      .sort({ createdAt: -1 });

    const CompatibilityScore = require('../models/CompatibilityScore');
    const populatedInterests = await Promise.all(
      interests.map(async (interest) => {
        if (!interest.tenantId || !interest.listingId) {
          return interest.toObject();
        }
        const scoreDoc = await CompatibilityScore.findOne({
          tenantId: interest.tenantId._id,
          listingId: interest.listingId._id,
        });
        return {
          ...interest.toObject(),
          compatibility: scoreDoc ? { score: scoreDoc.score, explanation: scoreDoc.explanation } : null,
        };
      })
    );

    res.status(200).json(populatedInterests);
  } catch (error) {
    res.status(500).json({ message: 'Server error while retrieving interests', error: error.message });
  }
};

const getInterestById = async (req, res) => {
  try {
    const { id } = req.params;

    const interest = await InterestRequest.findById(id)
      .populate('tenantId', 'name email role')
      .populate({
        path: 'listingId',
        populate: { path: 'ownerId', select: 'name email role' }
      });

    if (!interest) {
      return res.status(404).json({ message: 'Interest request not found' });
    }

    const isTenant = interest.tenantId._id.toString() === req.user.id;
    const isOwner = interest.listingId.ownerId._id.toString() === req.user.id;

    if (!isTenant && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this request' });
    }

    res.status(200).json(interest);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving interest details', error: error.message });
  }
};

module.exports = {
  createInterest,
  updateInterestStatus,
  getInterests,
  getInterestById,
};
