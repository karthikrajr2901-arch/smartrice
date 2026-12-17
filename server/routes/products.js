const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const authMiddleware = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const { broadcast } = require('../services/realtimeHub');

const router = express.Router();

function formatProduct(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj.id || String(obj._id),
  };
}

function findProductQuery(paramId) {
  if (mongoose.Types.ObjectId.isValid(paramId)) {
    return { $or: [{ id: String(paramId) }, { _id: paramId }] };
  }
  return { id: String(paramId) };
}

function validateProductInput(body) {
  const { name, variety, category, price, stock, image, description } = body;

  if (!name || !String(name).trim()) return 'Rice Name is required.';
  if (!variety || !String(variety).trim()) return 'Rice Variety is required.';
  if (!category || !String(category).trim()) return 'Category is required.';
  if (price === undefined || price === null || price === '' || Number(price) <= 0 || Number.isNaN(Number(price))) {
    return 'Price per kg must be greater than 0.';
  }
  if (stock === undefined || stock === null || stock === '' || Number(stock) < 0 || Number.isNaN(Number(stock))) {
    return 'Available Stock (kg) must be 0 or greater.';
  }
  if (!image || !String(image).trim()) return 'Rice Image URL is required.';
  if (!description || !String(description).trim()) return 'Description is required.';

  return null;
}

// GET /api/products - Public: get all rice products from MongoDB
router.get('/', async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    return res.status(200).json(products.map(formatProduct));
  } catch (error) {
    console.error('Get products error:', error);
    return res.status(500).json({ message: 'Failed to load products.' });
  }
});

// GET /api/products/:id - Public: get single rice product by id or _id
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findOne(findProductQuery(req.params.id));
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.status(200).json(formatProduct(product));
  } catch (error) {
    console.error('Get product by id error:', error);
    return res.status(500).json({ message: 'Failed to load product.' });
  }
});

// POST /api/products - Admin only: create a new rice product
router.post('/', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const validationError = validateProductInput(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const {
      name,
      variety,
      category,
      price,
      stock,
      image,
      description,
      smartScore = 90,
      rating = 4.5,
      isOrganic,
    } = req.body;

    const organicFlag =
      typeof isOrganic === 'boolean'
        ? isOrganic
        : String(category).toLowerCase().includes('organic') ||
          String(name).toLowerCase().includes('organic');

    const newProduct = new Product({
      name: String(name).trim(),
      variety: String(variety).trim(),
      category: String(category).trim(),
      price: Number(price),
      stock: Number(stock),
      image: String(image).trim(),
      description: String(description).trim(),
      smartScore: Math.min(100, Math.max(0, Number(smartScore) || 90)),
      rating: Math.min(5, Math.max(0, Number(rating) || 4.5)),
      isOrganic: organicFlag,
      createdBy: req.user.userId,
    });

    // Set string id equal to _id so frontend routes and keys work uniformly
    newProduct.id = String(newProduct._id);
    const saved = await newProduct.save();

    return res.status(201).json({
      message: 'Rice product added successfully!',
      product: formatProduct(saved),
    });
  } catch (error) {
    console.error('Create product error:', error);
    if (error.name === 'ValidationError') {
      const firstMsg = Object.values(error.errors)[0]?.message || 'Invalid product data.';
      return res.status(400).json({ message: firstMsg });
    }
    return res.status(500).json({ message: 'Failed to add product.' });
  }
});

// PUT /api/products/:id - Admin only: update an existing rice product
router.put('/:id', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const validationError = validateProductInput(req.body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const {
      name,
      variety,
      category,
      price,
      stock,
      image,
      description,
      smartScore,
      rating,
      isOrganic,
    } = req.body;

    const organicFlag =
      typeof isOrganic === 'boolean'
        ? isOrganic
        : String(category).toLowerCase().includes('organic') ||
          String(name).toLowerCase().includes('organic');

    const updateData = {
      name: String(name).trim(),
      variety: String(variety).trim(),
      category: String(category).trim(),
      price: Number(price),
      stock: Number(stock),
      image: String(image).trim(),
      description: String(description).trim(),
      isOrganic: organicFlag,
    };

    if (smartScore !== undefined) updateData.smartScore = Math.min(100, Math.max(0, Number(smartScore)));
    if (rating !== undefined) updateData.rating = Math.min(5, Math.max(0, Number(rating)));

    const updated = await Product.findOneAndUpdate(
      findProductQuery(req.params.id),
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    broadcast('stock_updated', {
      updates: [{ id: updated.id || String(updated._id), stock: updated.stock, price: updated.price }],
    });

    return res.status(200).json({
      message: 'Rice product updated successfully!',
      product: formatProduct(updated),
    });
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({ message: 'Failed to update product.' });
  }
});

// DELETE /api/products/:id - Admin only: delete a rice product
router.delete('/:id', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const deleted = await Product.findOneAndDelete(findProductQuery(req.params.id));
    if (!deleted) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.status(200).json({ message: 'Product deleted successfully!' });
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({ message: 'Failed to delete product.' });
  }
});

module.exports = router;
