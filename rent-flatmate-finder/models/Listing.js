const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    rent: {
      type: Number,
      required: true,
    },
    availableFrom: {
      type: Date,
      required: true,
    },
    roomType: {
      type: String,
      required: true,
      trim: true,
    },
    furnishStatus: {
      type: String,
      required: true,
      trim: true,
    },
    isFilled: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Listing', ListingSchema);
