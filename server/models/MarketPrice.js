const mongoose = require('mongoose');

const marketPriceSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      default: 'Tamil Nadu',
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    market: {
      type: String,
      default: '',
      trim: true,
    },
    commodity: {
      type: String,
      required: true,
      trim: true,
    },
    commodityType: {
      type: String,
      enum: ['milled_rice', 'paddy'],
      required: true,
    },
    variety: {
      type: String,
      default: 'Common',
      trim: true,
    },
    priceType: {
      type: String,
      enum: ['wholesale', 'retail'],
      required: true,
    },
    minPricePerQuintal: {
      type: Number,
      default: null,
    },
    maxPricePerQuintal: {
      type: Number,
      default: null,
    },
    modalPricePerQuintal: {
      type: Number,
      default: null,
    },
    minPricePerKg: {
      type: Number,
      default: null,
    },
    maxPricePerKg: {
      type: Number,
      default: null,
    },
    modalPricePerKg: {
      type: Number,
      default: null,
    },
    source: {
      type: String,
      required: true,
      trim: true,
    },
    reportedDate: {
      type: Date,
      required: true,
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

marketPriceSchema.index(
  {
    district: 1,
    market: 1,
    commodity: 1,
    variety: 1,
    commodityType: 1,
    priceType: 1,
    reportedDate: 1,
    source: 1,
  },
  { unique: true }
);

module.exports = mongoose.model('MarketPrice', marketPriceSchema);
