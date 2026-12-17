import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { OrderAPI, PaymentAPI } from '../services/api';
import './Checkout.css';
import { formatPrice, calculateCartTotals } from '../utils/currency';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const navigate = useNavigate();
  const { cartItems, clearCart } = useCart();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    state: user?.state || '',
    pincode: user?.pincode || '',
    paymentMethod: 'cod'
  });

  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');
  const [placedTotal, setPlacedTotal] = useState(0);
  const [placedPaymentInfo, setPlacedPaymentInfo] = useState({ status: 'Pending', paymentId: '' });
  const [testGatewayModal, setTestGatewayModal] = useState(null);
  const [testUpiOrCard, setTestUpiOrCard] = useState('');
  const [testPaymentError, setTestPaymentError] = useState('');

  // Financials
  const { subtotal, delivery, total } = calculateCartTotals(cartItems);

  const validateForm = () => {
    let newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = 'Full Name is required';
    if (!formData.phone.trim() || formData.phone.length < 10) newErrors.phone = 'Valid 10-digit Phone Number is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.state.trim()) newErrors.state = 'State is required';
    if (!formData.pincode.trim() || formData.pincode.length < 5) newErrors.pincode = 'Valid Pincode is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    // Clear error for that field when typing
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const finalizeOrder = async ({ paymentStatus = 'Pending', paymentId = '', razorpayOrderId = '' } = {}) => {
    const currentTotal = total;
    const { data, error } = await OrderAPI.createOrder({
      items: cartItems,
      shippingAddress: {
        fullName: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
      },
      paymentMethod: formData.paymentMethod,
      paymentStatus,
      paymentId,
      razorpayOrderId,
      subtotal,
      delivery,
      discount: 0,
      total: currentTotal,
    });

    setIsProcessing(false);
    if (error) {
      alert(error);
      return;
    }

    setPlacedOrderId(data?.order?.orderId || `SMR-${Math.floor(100000 + Math.random() * 900000)}`);
    setPlacedTotal(currentTotal);
    setPlacedPaymentInfo({ status: paymentStatus, paymentId });
    await clearCart();
    setOrderPlaced(true);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      alert('Your cart is empty!');
      navigate('/marketplace');
      return;
    }

    if (!validateForm()) return;

    if (!user || !localStorage.getItem('smartrice_token')) {
      alert('Please login to place an order.');
      navigate('/login');
      return;
    }

    setIsProcessing(true);

    // Cash on Delivery skips online payment gateway
    if (formData.paymentMethod === 'cod') {
      await finalizeOrder({ paymentStatus: 'Pending' });
      return;
    }

    // Online Payment (UPI / Card) -> create payment order
    const { data: payOrder, error: payErr } = await PaymentAPI.createOrder({
      amount: total,
      paymentMethod: formData.paymentMethod,
    });

    if (payErr || !payOrder) {
      setIsProcessing(false);
      alert(payErr || 'Unable to start payment gateway.');
      return;
    }

    if (payOrder.mode === 'razorpay') {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setIsProcessing(false);
        alert('Failed to load Razorpay Checkout. Please check your internet connection.');
        return;
      }

      const rzp = new window.Razorpay({
        key: payOrder.keyId,
        amount: payOrder.amount,
        currency: payOrder.currency || 'INR',
        name: 'SmartRice AI',
        description: `Order Payment (${cartItems.length} item${cartItems.length > 1 ? 's' : ''})`,
        order_id: payOrder.orderId,
        prefill: {
          name: formData.fullName,
          email: user?.email || '',
          contact: formData.phone,
        },
        theme: { color: '#2e7d32' },
        handler: async (response) => {
          const { data: verData, error: verErr } = await PaymentAPI.verifyPayment({
            mode: 'razorpay',
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (verErr || !verData?.verified) {
            setIsProcessing(false);
            alert(verErr || 'Payment verification failed.');
            return;
          }
          await finalizeOrder({
            paymentStatus: 'Paid',
            paymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
          });
        },
        modal: {
          ondismiss: () => setIsProcessing(false),
        },
      });
      rzp.open();
      return;
    }

    // Built-in Test Gateway Modal (when RAZORPAY_KEY_ID is not set in server/.env)
    setIsProcessing(false);
    setTestUpiOrCard('');
    setTestPaymentError('');
    setTestGatewayModal(payOrder);
  };

  const handleConfirmTestPayment = async () => {
    if (!testGatewayModal) return;

    const trimmed = testUpiOrCard.trim();
    if (formData.paymentMethod === 'upi') {
      if (!/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(trimmed)) {
        setTestPaymentError('Please enter a valid UPI ID (e.g. name@okicici).');
        return;
      }
    } else {
      const digitsOnly = trimmed.replace(/\s+/g, '');
      if (!/^\d{13,19}$/.test(digitsOnly)) {
        setTestPaymentError('Please enter a valid 13 to 19 digit card number.');
        return;
      }
    }

    setTestPaymentError('');
    setIsProcessing(true);
    const fakePaymentId = `pay_test_${Date.now()}`;
    const { data: verData, error: verErr } = await PaymentAPI.verifyPayment({
      mode: 'test',
      razorpay_order_id: testGatewayModal.orderId,
      razorpay_payment_id: fakePaymentId,
    });
    setTestGatewayModal(null);

    if (verErr || !verData?.verified) {
      setIsProcessing(false);
      alert(verErr || 'Test payment verification failed.');
      return;
    }

    await finalizeOrder({
      paymentStatus: 'Paid',
      paymentId: fakePaymentId,
      razorpayOrderId: testGatewayModal.orderId,
    });
  };

  if (orderPlaced) {
    return (
      <div className="checkout-success-container">
        <div className="success-card animate-in">
          <div className="success-icon">✅</div>
          <h2>Order Placed Successfully!</h2>
          <p>Thank you, <strong>{formData.fullName}</strong>. Your order has been confirmed.</p>
          <div className="order-details-box">
            <p><strong>Order ID:</strong> #{placedOrderId}</p>
            <p><strong>Amount:</strong> {formatPrice(placedTotal)} via {formData.paymentMethod.toUpperCase()} ({placedPaymentInfo.status})</p>
            {placedPaymentInfo.paymentId && (
              <p><strong>Transaction ID:</strong> {placedPaymentInfo.paymentId}</p>
            )}
            <p><strong>Delivery to:</strong> {formData.city}, {formData.state}</p>
          </div>
          <Link to="/" className="btn-home">Return to Home</Link>
          <Link to="/orders" className="btn-orders">Track Order</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <div className="checkout-header">
        <h1>Secure Checkout</h1>
      </div>

      <div className="checkout-layout">
        {/* Left Side: Forms */}
        <div className="checkout-forms">
          <form id="checkout-form" onSubmit={handlePlaceOrder}>
            
            {/* 1. Delivery Address */}
            <div className="checkout-section">
              <h2>1. Delivery Address</h2>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Full Name</label>
                  <input 
                    type="text" 
                    name="fullName"
                    value={formData.fullName} 
                    onChange={handleChange}
                    className={errors.fullName ? 'error-input' : ''}
                  />
                  {errors.fullName && <span className="error-text">{errors.fullName}</span>}
                </div>
                
                <div className="form-group full-width">
                  <label>Phone Number</label>
                  <input 
                    type="tel" 
                    name="phone"
                    value={formData.phone} 
                    onChange={handleChange}
                    className={errors.phone ? 'error-input' : ''}
                  />
                  {errors.phone && <span className="error-text">{errors.phone}</span>}
                </div>

                <div className="form-group full-width">
                  <label>Street Address</label>
                  <textarea 
                    name="address"
                    rows="3"
                    value={formData.address} 
                    onChange={handleChange}
                    className={errors.address ? 'error-input' : ''}
                  ></textarea>
                  {errors.address && <span className="error-text">{errors.address}</span>}
                </div>

                <div className="form-group">
                  <label>City</label>
                  <input 
                    type="text" 
                    name="city"
                    value={formData.city} 
                    onChange={handleChange}
                    className={errors.city ? 'error-input' : ''}
                  />
                  {errors.city && <span className="error-text">{errors.city}</span>}
                </div>

                <div className="form-group">
                  <label>State</label>
                  <input 
                    type="text" 
                    name="state"
                    value={formData.state} 
                    onChange={handleChange}
                    className={errors.state ? 'error-input' : ''}
                  />
                  {errors.state && <span className="error-text">{errors.state}</span>}
                </div>

                <div className="form-group">
                  <label>Pincode / Zip</label>
                  <input 
                    type="text" 
                    name="pincode"
                    value={formData.pincode} 
                    onChange={handleChange}
                    className={errors.pincode ? 'error-input' : ''}
                  />
                  {errors.pincode && <span className="error-text">{errors.pincode}</span>}
                </div>
              </div>
            </div>

            {/* 2. Payment Method */}
            <div className="checkout-section">
              <h2>2. Payment Method</h2>
              <div className="payment-options">
                <label className={`payment-option ${formData.paymentMethod === 'cod' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="cod" 
                    checked={formData.paymentMethod === 'cod'}
                    onChange={handleChange}
                  />
                  <div className="payment-info">
                    <span className="payment-title">Cash on Delivery</span>
                    <span className="payment-desc">Pay when you receive the order</span>
                  </div>
                </label>

                <label className={`payment-option ${formData.paymentMethod === 'upi' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="upi" 
                    checked={formData.paymentMethod === 'upi'}
                    onChange={handleChange}
                  />
                  <div className="payment-info">
                    <span className="payment-title">UPI / Wallet</span>
                    <span className="payment-desc">Google Pay, PhonePe, Paytm</span>
                  </div>
                </label>

                <label className={`payment-option ${formData.paymentMethod === 'card' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="card" 
                    checked={formData.paymentMethod === 'card'}
                    onChange={handleChange}
                  />
                  <div className="payment-info">
                    <span className="payment-title">Credit / Debit Card</span>
                    <span className="payment-desc">Visa, MasterCard, Amex</span>
                  </div>
                </label>
              </div>
            </div>
          </form>
        </div>

        {/* Right Side: Order Summary */}
        <div className="checkout-sidebar">
          <div className="order-summary-card">
            <h2>3. Order Summary</h2>
            
            <div className="summary-items-list">
              {cartItems.map(item => (
                <div className="summary-item" key={item.id}>
                  <div className="summary-item-img">
                    <img src={item.image} alt={item.name} />
                  </div>
                  <div className="summary-item-info">
                    <h4>{item.name}</h4>
                    <p>Qty: {item.quantity} {item.unit || 'kg'}</p>
                  </div>
                  <div className="summary-item-price">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <h2>4. Price Breakdown</h2>
            <div className="price-breakdown">
              <div className="breakdown-row">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="breakdown-row">
                <span>Delivery</span>
                <span>{delivery === 0 ? 'FREE' : formatPrice(delivery)}</span>
              </div>
              <div className="breakdown-divider"></div>
              <div className="breakdown-row total">
                <span>Total Amount</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <button 
              type="submit" 
              form="checkout-form" 
              className="btn-place-order"
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing Payment...' : `Place Order • ${formatPrice(total)}`}
            </button>
            
            <p className="secure-badge">🔒 Safe & Secure Checkout</p>
          </div>
        </div>
      </div>

      {testGatewayModal && (
        <div className="payment-modal-overlay">
          <div className="payment-modal-card animate-in">
            <div className="payment-modal-header">
              <div>
                <span className="payment-test-badge">TEST PAYMENT GATEWAY</span>
                <h3>SmartRice Secure Pay</h3>
              </div>
              <button
                type="button"
                className="payment-modal-close"
                onClick={() => setTestGatewayModal(null)}
              >
                ×
              </button>
            </div>
            <div className="payment-modal-body">
              <div className="payment-amount-row">
                <span>Payable Amount</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <div className="form-group">
                <label>{formData.paymentMethod === 'upi' ? 'UPI ID *' : 'Card Number *'}</label>
                <input
                  type="text"
                  placeholder={formData.paymentMethod === 'upi' ? 'e.g. name@okicici' : 'e.g. 4111 1111 1111 1111'}
                  value={testUpiOrCard}
                  onChange={(e) => {
                    setTestUpiOrCard(e.target.value);
                    if (testPaymentError) setTestPaymentError('');
                  }}
                />
                {testPaymentError && <span className="payment-error-text">{testPaymentError}</span>}
              </div>
              <p className="payment-test-note">
                Test Mode active (no real money is charged). Add <code>RAZORPAY_KEY_ID</code> &amp;{' '}
                <code>RAZORPAY_KEY_SECRET</code> in <code>server/.env</code> to use live Razorpay Checkout.
              </p>
            </div>
            <div className="payment-modal-actions">
              <button
                type="button"
                className="btn-payment-cancel"
                onClick={() => setTestGatewayModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-payment-confirm"
                onClick={handleConfirmTestPayment}
                disabled={isProcessing}
              >
                {isProcessing ? 'Verifying...' : `Pay ${formatPrice(total)}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}