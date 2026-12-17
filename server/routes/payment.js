const express = require('express');
const crypto = require('crypto');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

function getRazorpayKeys() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  return { keyId, keySecret, configured: Boolean(keyId && keySecret) };
}

// POST /api/payment/create-order
router.post('/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR' } = req.body || {};
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: 'Valid payment amount is required.' });
    }

    const amountInPaise = Math.round(numericAmount * 100);
    const { keyId, keySecret, configured } = getRazorpayKeys();

    if (configured) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency,
          receipt: `smr_${Date.now()}`,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!rzpRes.ok) {
        const errText = await rzpRes.text().catch(() => '');
        return res.status(502).json({
          message: `Razorpay order creation failed: ${errText.slice(0, 120)}`,
        });
      }

      const rzpOrder = await rzpRes.json();
      return res.status(200).json({
        mode: 'razorpay',
        keyId,
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
      });
    }

    // Built-in Test Gateway Mode (when RAZORPAY_KEY_ID / SECRET are not set in .env)
    return res.status(200).json({
      mode: 'test',
      keyId: 'rzp_test_demo',
      orderId: `order_test_${Date.now()}`,
      amount: amountInPaise,
      currency,
    });
  } catch (error) {
    console.error('Create payment order error:', error);
    return res.status(500).json({ message: 'Failed to initialize payment.' });
  }
});

// POST /api/payment/verify
router.post('/verify', async (req, res) => {
  try {
    const {
      mode = 'test',
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ message: 'Payment ID and Order ID are required.' });
    }

    if (mode === 'razorpay') {
      const { keySecret, configured } = getRazorpayKeys();
      if (!configured || !razorpay_signature) {
        return res.status(400).json({ message: 'Payment signature verification failed.' });
      }

      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({ message: 'Invalid payment signature.' });
      }
    }

    return res.status(200).json({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    return res.status(500).json({ message: 'Failed to verify payment.' });
  }
});

module.exports = router;
