import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mockProducts } from '../data/mockProducts';
import { OrderAPI, subscribeToRealtimeEvents } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './Orders.css';
import { formatPrice, calculateCartTotals } from '../utils/currency';

const TRACKING_STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

const DEMO_ORDERS = [
  {
    id: 'SMR-839211',
    date: 'Oct 15, 2026',
    payment: 'Card',
    status: 'Shipped',
    items: [
      { ...mockProducts[0], quantity: 5 },
      { ...mockProducts[2], quantity: 2 },
    ],
  },
  {
    id: 'SMR-449102',
    date: 'Sep 28, 2026',
    payment: 'UPI',
    status: 'Delivered',
    items: [
      { ...mockProducts[1], quantity: 10 },
    ],
  },
].map((order) => ({
  ...order,
  total: calculateCartTotals(order.items).total,
}));

function mapApiOrder(order) {
  return {
    id: order.orderId || order._id,
    date: order.createdAt
      ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'Just now',
    payment: String(order.paymentMethod || 'COD').toUpperCase(),
    status: order.status || 'Placed',
    total: Number(order.total || 0),
    items: (order.items || []).map((item) => ({
      ...item,
      id: item.productId || item.id,
    })),
  };
}

export default function Orders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const isAuthenticated = Boolean(user && localStorage.getItem('smartrice_token'));

  const [orders, setOrders] = useState(isAuthenticated ? [] : DEMO_ORDERS);
  const [loading, setLoading] = useState(isAuthenticated);
  const [trackingOrder, setTrackingOrder] = useState(null);

  const loadOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders(DEMO_ORDERS);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await OrderAPI.getOrders();
    setLoading(false);
    if (!error && Array.isArray(data?.orders)) {
      setOrders(data.orders.map(mapApiOrder));
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    return subscribeToRealtimeEvents({
      order_created: (payload) => {
        if (payload?.order) {
          const mapped = mapApiOrder(payload.order);
          setOrders((prev) => [mapped, ...prev.filter((o) => o.id !== mapped.id)]);
        }
      },
      order_status_updated: (payload) => {
        if (payload?.orderId && payload?.status) {
          setOrders((prev) =>
            prev.map((o) => (o.id === payload.orderId ? { ...o, status: payload.status } : o))
          );
        }
      },
    });
  }, [isAuthenticated]);

  const getStepIndex = (status) => {
    return TRACKING_STEPS.indexOf(status);
  };

  const toggleTracking = (orderId) => {
    if (trackingOrder === orderId) {
      setTrackingOrder(null);
    } else {
      setTrackingOrder(orderId);
    }
  };

  const handleBuyAgain = async (order) => {
    for (const item of order.items || []) {
      await addToCart(item, item.quantity || 1);
    }
    navigate('/cart');
  };

  return (
    <div className="orders-container">
      <div className="orders-header">
        <h1>My Orders</h1>
        <p>View and track your previous rice deliveries</p>
      </div>

      <div className="orders-list">
        {loading ? (
          <div className="order-card">
            <p>Loading your live orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="order-card">
            <h3>No orders yet</h3>
            <p>Place your first rice order from the marketplace to track it live here.</p>
            <Link to="/marketplace" className="btn-action primary" style={{ display: 'inline-block', marginTop: '0.75rem', textDecoration: 'none' }}>
              Browse Marketplace
            </Link>
          </div>
        ) : orders.map(order => (
          <div className="order-card" key={order.id}>
            
            <div className="order-header">
              <div className="order-meta">
                <div className="meta-block">
                  <span className="meta-label">Order ID</span>
                  <span className="meta-value">#{order.id}</span>
                </div>
                <div className="meta-block">
                  <span className="meta-label">Date Placed</span>
                  <span className="meta-value">{order.date}</span>
                </div>
                <div className="meta-block">
                  <span className="meta-label">Total Amount</span>
                  <span className="meta-value">{formatPrice(order.total)}</span>
                </div>
                <div className="meta-block">
                  <span className="meta-label">Payment</span>
                  <span className="meta-value">{order.payment}</span>
                </div>
              </div>
              
              <div className="order-status-badge">
                <span className={`status-pill ${order.status.toLowerCase()}`}>
                  {order.status}
                </span>
              </div>
            </div>

            <div className="order-items">
              {order.items.map(item => (
                <div className="order-item" key={item.id}>
                  <img src={item.image} alt={item.name} />
                  <div className="item-details">
                    <h4>{item.name}</h4>
                    <p>Qty: {item.quantity} {item.unit || 'kg'}</p>
                  </div>
                  <div className="item-price">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="order-actions">
              <button className="btn-action outline">View Order</button>
              <button className="btn-action outline" onClick={() => toggleTracking(order.id)}>
                {trackingOrder === order.id ? 'Hide Tracking' : 'Track Order'}
              </button>
              <button className="btn-action primary" onClick={() => handleBuyAgain(order)}>Buy Again</button>
            </div>

            {/* Tracking Pipeline Dropdown */}
            {trackingOrder === order.id && (
              <div className="tracking-pipeline animate-in">
                <h3>Tracking Progress</h3>
                <div className="pipeline-track">
                  {TRACKING_STEPS.map((step, idx) => {
                    const currentIdx = getStepIndex(order.status);
                    const isCompleted = idx <= currentIdx;
                    const isActive = idx === currentIdx;
                    
                    return (
                      <div className={`pipeline-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`} key={step}>
                        <div className="step-icon">
                          {isCompleted ? '✓' : idx + 1}
                        </div>
                        <div className="step-label">{step}</div>
                        {idx < TRACKING_STEPS.length - 1 && (
                          <div className={`step-line ${isCompleted && idx < currentIdx ? 'filled' : ''}`}></div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {order.status !== 'Delivered' && (
                  <p className="tracking-eta">Estimated Delivery: <strong>Tomorrow, by 8 PM</strong></p>
                )}
              </div>
            )}

          </div>
        ))}
      </div>
    </div>
  );
}