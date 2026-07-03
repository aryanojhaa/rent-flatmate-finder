const mongoose = require('mongoose');

const InterestRequestSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// A tenant can only send one interest request per listing
InterestRequestSchema.index({ tenantId: 1, listingId: 1 }, { unique: true });

module.exports = mongoose.model('InterestRequest', InterestRequestSchema);
