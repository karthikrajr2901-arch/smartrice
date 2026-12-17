import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './Cart.css';
import { formatPrice, calculateCartTotals } from '../utils/currency';

export default function Cart() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, updateQuantity, removeFromCart, addToCart, loading } = useCart();
  const isAuthenticated = Boolean(user && localStorage.getItem('smartrice_token'));

  const [savedItems, setSavedItems] = useState([]);

  // Calculate totals
  const { subtotal, delivery, total } = calculateCartTotals(cartItems);

  const removeItem = (id) => {
    removeFromCart(id);
  };

  const saveForLater = (item) => {
    removeFromCart(item.id);
    setSavedItems(prev => [...prev, item]);
  };

  const moveToCart = async (item) => {
    setSavedItems(prev => prev.filter(i => i.id !== item.id));
    await addToCart(item, item.quantity);
  };

  return (
    <div className="cart-page-container">
      <div className="cart-header">
        <h1>Your Shopping Cart</h1>
        <p>{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} in your cart</p>
      </div>

      {cartItems.length > 0 ? (
        <div className="cart-layout">
          {/* Main Cart Area */}
          <div className="cart-items-section">
            {cartItems.map(item => (
              <div className="cart-item-card" key={item.id}>
                <div className="cart-item-image">
                  <img src={item.image} alt={item.name} />
                </div>
                
                <div className="cart-item-details">
                  <Link to={`/product/${item.id}`} className="item-title">{item.name}</Link>
                  <p className="item-variety">{item.variety}</p>
                  <div className="item-price-mobile">{formatPrice(item.price)}/{item.unit || 'kg'}</div>
                  
                  <div className="item-actions">
                    <button className="action-btn" onClick={() => saveForLater(item)}>Save for later</button>
                    <span className="action-divider">|</span>
                    <button className="action-btn remove" onClick={() => removeItem(item.id)}>Remove</button>
                  </div>
                </div>

                <div className="cart-item-controls">
                  <div className="price-per-kg">{formatPrice(item.price)}/{item.unit || 'kg'}</div>
                  <div className="quantity-wrapper">
                    <button onClick={() => updateQuantity(item.id, -1)} disabled={item.quantity <= 1}>-</button>
                    <input type="text" value={`${item.quantity} ${item.unit || 'kg'}`} readOnly />
                    <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                  </div>
                  <div className="item-total-price">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="cart-summary-section">
            <div className="summary-card">
              <h2>Order Summary</h2>
              
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              
              <div className="summary-row">
                <span>Delivery</span>
                <span>{delivery === 0 ? <span className="free-text">FREE</span> : formatPrice(delivery)}</span>
              </div>
              
              <div className="summary-divider"></div>
              
              <div className="summary-row total">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>

              <button 
                className="btn-checkout" 
                onClick={() => navigate(isAuthenticated ? '/checkout' : '/login')}
              >
                {isAuthenticated ? 'Proceed to Checkout' : 'Login to Checkout'}
              </button>
              
              <Link to="/marketplace" className="btn-continue">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-cart-state">
          <div className="empty-cart-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Looks like you haven't added any rice to your cart yet.</p>
          <Link to="/marketplace" className="btn-browse">Browse Marketplace</Link>
        </div>
      )}

      {/* Saved for Later Section */}
      {savedItems.length > 0 && (
        <div className="saved-items-section">
          <h2>Saved for Later ({savedItems.length})</h2>
          <div className="saved-grid">
            {savedItems.map(item => (
              <div className="saved-item-card" key={`saved-${item.id}`}>
                <img src={item.image} alt={item.name} />
                <div className="saved-info">
                  <h4>{item.name}</h4>
                  <p>{formatPrice(item.price)}/{item.unit || 'kg'}</p>
                  <button className="btn-move-cart" onClick={() => moveToCart(item)}>
                    Move to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}