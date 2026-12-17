import { Link, useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import './Wishlist.css';
import { formatPrice } from '../utils/currency';

export default function Wishlist() {
  const navigate = useNavigate();
  const { wishlist, removeFromWishlist, loading } = useWishlist();
  const { addToCart } = useCart();

  const handleRemove = (id) => {
    removeFromWishlist(id);
  };

  const handleAddToCart = async (item) => {
    await addToCart(item, 1);
    handleRemove(item.id);
  };

  return (
    <div className="wishlist-container">
      <div className="wishlist-header">
        <h1>❤️ My Wishlist</h1>
        <p>Products you liked and saved.</p>
      </div>

      {loading ? (
        <div className="loading-state">Loading your wishlist...</div>
      ) : wishlist.length > 0 ? (
        <div className="wishlist-grid">
          {wishlist.map(item => (
            <div className="wishlist-card animate-in" key={item.id}>
              <div className="wishlist-img-wrapper">
                <img src={item.image} alt={item.name} />
                <button type="button" className="btn-remove-icon" onClick={() => handleRemove(item.id)}>❌</button>
              </div>
              
              <div className="wishlist-content">
                <Link to={`/product/${item.id}`} className="wishlist-title">{item.name}</Link>
                
                <div className="wishlist-meta">
                  <div className="wishlist-rating">
                    <span className="star">⭐</span>
                    <span>{item.rating}</span>
                  </div>
                  <div className="wishlist-score">
                    🧠 Score: <strong>{item.smartScore}</strong>
                  </div>
                </div>

                <div className="wishlist-price">
                  {formatPrice(item.price)} <span>/ kg</span>
                </div>

                <div className="wishlist-actions">
                  <button type="button" className="btn-cart-full" onClick={() => handleAddToCart(item)}>
                    Add to Cart
                  </button>
                  <button type="button" className="btn-view-outline" onClick={() => navigate(`/product/${item.id}`)}>
                    View Product
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-wishlist">
          <div className="empty-heart">🤍</div>
          <h2>Your wishlist is empty.</h2>
          <p>Save products you love and find them here.</p>
          <Link to="/marketplace" className="btn-browse-market">Explore Rice Marketplace</Link>
        </div>
      )}
    </div>
  );
}