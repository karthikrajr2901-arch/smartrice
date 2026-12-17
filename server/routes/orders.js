const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const authMiddleware = require('../middleware/auth');
const requireAdmin = require('../middleware/admin');
const { broadcast, sendToUser, sendToAdmins } = require('../services/realtimeHub');

const router = express.Router();

router.use(authMiddleware);

// GET /api/orders - Fetch logged-in user's orders
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    console.error('Get orders error:', error);
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

// GET /api/orders/admin/all - Admin only: fetch all customer orders
router.get('/admin/all', requireAdmin, async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 }).limit(100);
    return res.status(200).json({ orders });
  } catch (error) {
    console.error('Admin get orders error:', error);
    return res.status(500).json({ message: 'Failed to load all orders.' });
  }
});

// PUT /api/orders/:orderId/status - Admin only: update order tracking status in real time
router.put('/:orderId/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const order = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { $set: { status } },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const eventPayload = {
      orderId: order.orderId,
      status: order.status,
      updatedAt: order.updatedAt,
    };

    sendToUser(order.userId, 'order_status_updated', eventPayload);
    sendToAdmins('order_status_updated', eventPayload);
    sendToUser(order.userId, 'notification', {
      type: 'order',
      title: `Order #${order.orderId} ${status}`,
      message: `Your rice order status is now "${status}".`,
      icon: status === 'Delivered' ? '✅' : '🚚',
    });

    return res.status(200).json({ message: 'Order status updated.', order });
  } catch (error) {
    console.error('Update order status error:', error);
    return res.status(500).json({ message: 'Failed to update order status.' });
  }
});

// POST /api/orders - Place order, deduct stock, clear cart, and emit real-time events
router.post('/', async (req, res) => {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      paymentStatus,
      paymentId,
      razorpayOrderId,
      subtotal,
      delivery,
      discount,
      total,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty.' });
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.address ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({ message: 'Complete shipping address is required.' });
    }

    const orderId = `SMR-${Math.floor(100000 + Math.random() * 900000)}`;

    const normalizedItems = items.map((item) => ({
      productId: String(item.productId ?? item.id),
      name: item.name,
      variety: item.variety || '',
      price: Number(item.price),
      unit: item.unit || 'kg',
      image: item.image || '',
      quantity: Number(item.quantity) || 1,
    }));

    const order = await Order.create({
      orderId,
      userId: req.user.userId,
      items: normalizedItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'cod',
      paymentStatus: paymentStatus || (paymentMethod && paymentMethod !== 'cod' ? 'Paid' : 'Pending'),
      paymentId: paymentId || '',
      razorpayOrderId: razorpayOrderId || '',
      subtotal: Number(subtotal),
      delivery: Number(delivery),
      discount: Number(discount || 0),
      total: Number(total),
    });

    // Deduct stock in MongoDB for each ordered item
    const stockUpdates = [];
    for (const item of normalizedItems) {
      const query = mongoose.Types.ObjectId.isValid(item.productId)
        ? { $or: [{ id: item.productId }, { _id: item.productId }] }
        : { id: item.productId };
      const prod = await Product.findOne(query);
      if (prod) {
        prod.stock = Math.max(0, Number(prod.stock || 0) - item.quantity);
        await prod.save();
        stockUpdates.push({ id: prod.id || String(prod._id), stock: prod.stock });
      }
    }

    // Clear the user's cart in MongoDB after order placement
    await Cart.findOneAndUpdate(
      { userId: req.user.userId },
      { $set: { items: [] } }
    );

    // Emit real-time events
    if (stockUpdates.length > 0) {
      broadcast('stock_updated', { updates: stockUpdates });
    }
    sendToUser(req.user.userId, 'order_created', { order });
    sendToAdmins('order_created', { order });
    sendToUser(req.user.userId, 'notification', {
      type: 'order',
      title: `Order Placed #${order.orderId}`,
      message: `Your order of ₹${Number(order.total).toFixed(2)} has been placed successfully.`,
      icon: '📦',
    });

    return res.status(201).json({
      message: 'Order placed successfully!',
      order,
    });
  } catch (error) {
    console.error('Create order error:', error);
    return res.status(500).json({ message: 'Failed to place order.' });
  }
});

module.exports = router;
