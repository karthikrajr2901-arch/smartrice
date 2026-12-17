const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      unique: true,
      sparse: true,
    },
    name: {
      type: String,
      required: [true, 'Rice Name is required'],
      trim: true,
    },
    variety: {
      type: String,
      required: [true, 'Rice Variety is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    unit: {
      type: String,
      default: 'kg',
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price per kg is required'],
      min: [0.01, 'Price per kg must be greater than 0'],
    },
    stock: {
      type: Number,
      required: [true, 'Available Stock (kg) is required'],
      min: [0, 'Stock cannot be negative'],
    },
    image: {
      type: String,
      required: [true, 'Rice Image is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    smartScore: {
      type: Number,
      default: 90,
      min: 0,
      max: 100,
    },
    scoreBreakdown: {
      quality: { type: Number, default: 90 },
      taste: { type: Number, default: 90 },
      health: { type: Number, default: 85 },
      value: { type: Number, default: 88 },
      popularity: { type: Number, default: 85 },
    },
    isOrganic: {
      type: Boolean,
      default: false,
    },
    popularity: {
      type: Number,
      default: 85,
    },
    characteristics: {
      length: { type: String, default: 'Medium Grain' },
      aroma: { type: String, default: 'Natural' },
      texture: { type: String, default: 'Soft & Fluffy' },
    },
    bestUses: {
      type: [String],
      default: ['Daily Meals'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product', productSchema);
