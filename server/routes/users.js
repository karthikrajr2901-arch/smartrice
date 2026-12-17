const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/users/profile - Fetch logged-in user's profile & real order stats
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Compute real order statistics from MongoDB orders collection (if present)
    let totalOrders = 0;
    let riceBoughtKg = 0;
    const varietiesSet = new Set();
    const varietyCounts = {};

    try {
      const ordersCollection = mongoose.connection.db.collection('orders');
      const userObjectId = new mongoose.Types.ObjectId(req.user.userId);
      const userOrders = await ordersCollection
        .find({
          $or: [
            { userId: req.user.userId },
            { userId: userObjectId },
            { user: userObjectId },
          ],
        })
        .toArray();

      totalOrders = userOrders.length;

      for (const order of userOrders) {
        if (Array.isArray(order.items)) {
          for (const item of order.items) {
            const qty = Number(item.quantity || item.qty || 0);
            const weightKg = Number(item.weightKg || item.weight || 1);
            riceBoughtKg += qty * weightKg;

            const varietyName = item.name || item.variety || item.title;
            if (varietyName) {
              varietiesSet.add(varietyName);
              varietyCounts[varietyName] = (varietyCounts[varietyName] || 0) + 1;
            }
          }
        }
      }
    } catch (statsError) {
      console.error('Order stats query warning:', statsError.message);
    }

    const favorites = Object.entries(varietyCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name, count]) => ({ name, count }));

    return res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
        role: user.role,
        aiPrefs: user.aiPrefs || {
          preferredRice: 'Basmati',
          budget: 'Medium (₹65 - ₹110/kg)',
          purpose: 'Daily Meals',
          health: 'Organic Only',
        },
        createdAt: user.createdAt,
      },
      stats: {
        totalOrders,
        riceBoughtKg: Math.round(riceBoughtKg * 100) / 100,
        varietiesTried: varietiesSet.size,
        favorites,
      },
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Failed to load profile.' });
  }
});

// PUT /api/users/profile - Update only the logged-in user's own profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, phone, address, city, state, pincode, aiPrefs } = req.body;

    if (!name || !email || !phone || !address) {
      return res.status(400).json({
        message: 'Name, email, phone, and address are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Ensure email isn't already taken by another user
    const existingWithEmail = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user.userId },
    });
    if (existingWithEmail) {
      return res.status(409).json({
        message: 'This email is already in use by another account.',
      });
    }

    const updateFields = {
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      address: address.trim(),
    };

    if (city !== undefined) updateFields.city = String(city).trim();
    if (state !== undefined) updateFields.state = String(state).trim();
    if (pincode !== undefined) updateFields.pincode = String(pincode).trim();

    if (aiPrefs && typeof aiPrefs === 'object') {
      updateFields.aiPrefs = {
        preferredRice: aiPrefs.preferredRice || 'Basmati',
        budget: aiPrefs.budget || 'Medium (₹65 - ₹110/kg)',
        purpose: aiPrefs.purpose || 'Daily Meals',
        health: aiPrefs.health || 'Organic Only',
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      message: 'Profile updated successfully!',
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        address: updatedUser.address,
        city: updatedUser.city,
        state: updatedUser.state,
        pincode: updatedUser.pincode,
        role: updatedUser.role,
        aiPrefs: updatedUser.aiPrefs,
        createdAt: updatedUser.createdAt,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);

    if (error.name === 'ValidationError') {
      const firstMessage = Object.values(error.errors)[0]?.message || 'Invalid profile data.';
      return res.status(400).json({ message: firstMessage });
    }

    if (error.code === 11000) {
      return res.status(409).json({ message: 'This email is already in use by another account.' });
    }

    return res.status(500).json({ message: 'Failed to update profile.' });
  }
});

module.exports = router;
