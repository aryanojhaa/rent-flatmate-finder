const TenantProfile = require('../models/TenantProfile');

// Create or Update Tenant Profile (Tenant only)
const upsertProfile = async (req, res) => {
  try {
    const { preferredLocation, budgetMin, budgetMax, moveInDate } = req.body;

    if (!preferredLocation || budgetMin === undefined || budgetMax === undefined || !moveInDate) {
      return res.status(400).json({ message: 'All fields are required (preferredLocation, budgetMin, budgetMax, moveInDate)' });
    }

    if (Number(budgetMin) > Number(budgetMax)) {
      return res.status(400).json({ message: 'budgetMin cannot be greater than budgetMax' });
    }

    // Find and update, or create if it doesn't exist
    const profile = await TenantProfile.findOneAndUpdate(
      { tenantId: req.user.id },
      {
        preferredLocation,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        moveInDate,
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Profile created/updated successfully',
      profile,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error while upserting profile', error: error.message });
  }
};

// Retrieve authenticated tenant's profile
const getMyProfile = async (req, res) => {
  try {
    const profile = await TenantProfile.findOne({ tenantId: req.user.id });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }
    res.status(200).json(profile);
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching profile', error: error.message });
  }
};

module.exports = {
  upsertProfile,
  getMyProfile,
};
