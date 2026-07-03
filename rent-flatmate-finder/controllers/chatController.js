const Message = require('../models/Message');
const InterestRequest = require('../models/InterestRequest');

// Fetch message history for a match (tenant or owner only, match must be accepted)
const getMessageHistory = async (req, res) => {
  try {
    const { matchId } = req.params;

    // 1. Fetch the match (InterestRequest) and check permissions
    const interest = await InterestRequest.findById(matchId).populate('listingId');
    if (!interest) {
      return res.status(404).json({ message: 'Match request not found' });
    }

    if (interest.status !== 'accepted') {
      return res.status(403).json({ message: 'Forbidden: Match has not been accepted' });
    }

    const isTenant = interest.tenantId.toString() === req.user.id;
    const isOwner = interest.listingId.ownerId.toString() === req.user.id;

    if (!isTenant && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this chat room' });
    }

    // 2. Fetch history messages
    const messages = await Message.find({ matchId })
      .populate('senderId', 'name email role')
      .sort({ timestamp: 1 }); // Sort ascending by time

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving chat history', error: error.message });
  }
};

module.exports = {
  getMessageHistory,
};
