import { Link } from 'react-router-dom';
import './ProductCard.css';

export default function ProductCard({ product }) {
  return (
    <div className="product-card">
      <div className="product-image">
        <img src={product.image} alt={product.name} />
        <span className="smart-score">⭐ {product.smartScore} Score</span>
        <button className="wishlist-btn" aria-label="Add to wishlist">❤️</button>
        {product.isOrganic && <span className="organic-badge">Organic</span>}
      </div>
      <div className="product-info">
        <div className="product-variety">{product.variety}</div>
        <h3>{product.name}</h3>
        <div className="product-meta">
          <span className="price">${product.price.toFixed(2)}/kg</span>
          <span className="rating">★ {product.rating}</span>
        </div>
        <button className="add-to-cart-btn">Add to Cart</button>
      </div>
    </div>
  );
}
