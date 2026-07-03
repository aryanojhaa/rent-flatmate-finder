const mongoose = require('mongoose');

const CompatibilityScoreSchema = new mongoose.Schema(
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
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    explanation: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure uniqueness per tenant/listing pair
CompatibilityScoreSchema.index({ tenantId: 1, listingId: 1 }, { unique: true });

module.exports = mongoose.model('CompatibilityScore', CompatibilityScoreSchema);
