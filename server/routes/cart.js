const express = require('express');
const Cart = require('../models/Cart');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// All cart routes require authentication
router.use(authMiddleware);

// GET /api/cart - Fetch logged-in user's cart
router.get('/', async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.userId });
    return res.status(200).json({ items: cart ? cart.items : [] });
  } catch (error) {
    console.error('Get cart error:', error);
    return res.status(500).json({ message: 'Failed to load cart.' });
  }
});

// POST /api/cart - Add product to cart or increment quantity
router.post('/', async (req, res) => {
  try {
    const { productId, id, name, variety = '', price, unit = 'kg', image = '', quantity = 1 } = req.body;
    const resolvedId = String(productId ?? id ?? '');

    if (!resolvedId || !name || price === undefined) {
      return res.status(400).json({
        message: 'Product ID, name, and price are required.',
      });
    }

    const qtyToAdd = Math.max(1, Number(quantity) || 1);
    let cart = await Cart.findOne({ userId: req.user.userId });

    if (!cart) {
      cart = new Cart({
        userId: req.user.userId,
        items: [
          {
            productId: resolvedId,
            name,
            variety,
            price: Number(price),
            unit,
            image,
            quantity: qtyToAdd,
          },
        ],
      });
    } else {
      const existingIndex = cart.items.findIndex(
        (item) => String(item.productId) === resolvedId
      );

      if (existingIndex > -1) {
        cart.items[existingIndex].quantity += qtyToAdd;
      } else {
        cart.items.push({
          productId: resolvedId,
          name,
          variety,
          price: Number(price),
          unit,
          image,
          quantity: qtyToAdd,
        });
      }
    }

    await cart.save();
    return res.status(200).json({
      message: `${name} added to cart!`,
      items: cart.items,
    });
  } catch (error) {
    console.error('Add to cart error:', error);
    return res.status(500).json({ message: 'Failed to add product to cart.' });
  }
});

// PUT /api/cart/:productId - Update item quantity
router.put('/:productId', async (req, res) => {
  try {
    const productId = String(req.params.productId);
    const { quantity } = req.body;
    const newQty = Number(quantity);

    if (!Number.isFinite(newQty) || newQty < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1.' });
    }

    const cart = await Cart.findOne({ userId: req.user.userId });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found.' });
    }

    const item = cart.items.find((i) => String(i.productId) === productId);
    if (!item) {
      return res.status(404).json({ message: 'Product not found in cart.' });
    }

    item.quantity = newQty;
    await cart.save();

    return res.status(200).json({ items: cart.items });
  } catch (error) {
    console.error('Update cart quantity error:', error);
    return res.status(500).json({ message: 'Failed to update cart quantity.' });
  }
});

// DELETE /api/cart/:productId - Remove a product from cart
router.delete('/:productId', async (req, res) => {
  try {
    const productId = String(req.params.productId);
    const cart = await Cart.findOne({ userId: req.user.userId });

    if (!cart) {
      return res.status(200).json({ items: [] });
    }

    cart.items = cart.items.filter((i) => String(i.productId) !== productId);
    await cart.save();

    return res.status(200).json({ items: cart.items });
  } catch (error) {
    console.error('Remove cart item error:', error);
    return res.status(500).json({ message: 'Failed to remove item from cart.' });
  }
});

// DELETE /api/cart - Clear the logged-in user's cart
router.delete('/', async (req, res) => {
  try {
    await Cart.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: { items: [] } }
    );
    return res.status(200).json({ items: [] });
  } catch (error) {
    console.error('Clear cart error:', error);
    return res.status(500).json({ message: 'Failed to clear cart.' });
  }
});

module.exports = router;
