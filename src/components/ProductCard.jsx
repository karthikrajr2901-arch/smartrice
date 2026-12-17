import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './ProductCard.css';
import { formatPrice } from '../utils/currency';

export default function ProductCard({ product }) {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const unitLabel = product.unit || 'kg';

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    toggleWishlist(product);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product, quantity);
  };

  const handleQtyChange = (e, delta) => {
    e.preventDefault();
    e.stopPropagation();
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const isLiked = isInWishlist(product.id);

  return (
    <div className="product-card">
      <Link to={`/product/${product.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div className="product-image">
          <img src={product.image} alt={product.name} />
          <span className="smart-score">⭐ {product.smartScore} Score</span>
          <button 
            type="button"
            className={`wishlist-btn ${isLiked ? 'liked' : ''}`} 
            aria-label="Add to wishlist"
            onClick={handleWishlistClick}
          >
            {isLiked ? '❤️' : '♡'}
          </button>
          {product.isOrganic && <span className="organic-badge">Organic</span>}
        </div>
        <div className="product-info">
          <div className="product-variety">{product.variety}</div>
          <h3>{product.name}</h3>
          <div className="product-meta">
            <span className="price">{formatPrice(product.price)}/{unitLabel}</span>
            <span className="rating">⭐ {product.rating}</span>
          </div>
          <div className="card-cart-row" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <div className="card-qty-selector">
              <button
                type="button"
                className="card-qty-btn"
                onClick={(e) => handleQtyChange(e, -1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="card-qty-val">{quantity} {unitLabel}</span>
              <button
                type="button"
                className="card-qty-btn"
                onClick={(e) => handleQtyChange(e, 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            <button 
              type="button"
              className="add-to-cart-btn"
              onClick={handleAddToCart}
            >
              Add to Cart
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
}
