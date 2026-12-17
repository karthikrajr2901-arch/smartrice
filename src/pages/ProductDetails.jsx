import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { mockProducts } from '../data/mockProducts';
import { ProductAPI, subscribeToRealtimeEvents } from '../services/api';
import ProductCard from '../components/ProductCard';
import SmartRiceScore from '../components/SmartRiceScore';
import ProductReviews from '../components/ProductReviews';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './ProductDetails.css';
import { formatPrice } from '../utils/currency';

export default function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState(mockProducts);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const handleWishlistClick = () => {
    if (!user) { navigate('/login'); return; }
    toggleWishlist(product);
  };

  useEffect(() => {
    let isMounted = true;
    async function loadProduct() {
      setLoading(true);
      const [{ data: prodData }, { data: listData }] = await Promise.all([
        ProductAPI.getById(id),
        ProductAPI.getAll(),
      ]);

      if (!isMounted) return;

      if (prodData) {
        setProduct(prodData);
      } else {
        const fallback = mockProducts.find(p => String(p.id) === String(id));
        setProduct(fallback || null);
      }

      if (Array.isArray(listData) && listData.length > 0) {
        setAllProducts(listData);
      }

      setQuantity(1);
      setLoading(false);
      window.scrollTo(0, 0);
    }

    loadProduct();
    return () => {
      isMounted = false;
    };
  }, [id]);

  useEffect(() => {
    return subscribeToRealtimeEvents({
      stock_updated: (payload) => {
        if (!Array.isArray(payload?.updates)) return;
        setProduct((prev) => {
          if (!prev) return prev;
          const match = payload.updates.find((u) => String(u.id) === String(prev.id));
          return match ? { ...prev, stock: match.stock ?? prev.stock, price: match.price ?? prev.price } : prev;
        });
      },
    });
  }, []);

  if (loading) {
    return (
      <div className="product-not-found">
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-not-found">
        <h2>Product not found</h2>
        <Link to="/marketplace" className="back-link">Return to Marketplace</Link>
      </div>
    );
  }

  const relatedProducts = allProducts
    .filter(p => p.variety === product.variety && String(p.id) !== String(product.id))
    .slice(0, 4);

  // If not enough related by variety, pad with popular
  if (relatedProducts.length < 4) {
    const more = allProducts
      .filter(p => String(p.id) !== String(product.id) && !relatedProducts.includes(p))
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 4 - relatedProducts.length);
    relatedProducts.push(...more);
  }

  const handleDecrease = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrease = () => {
    if (quantity < product.stock) setQuantity(quantity + 1);
  };

  return (
    <div className="product-details-page">
      {/* Breadcrumb */}
      <nav className="breadcrumb">
        <Link to="/marketplace">Marketplace</Link> &gt; <span>{product.variety}</span> &gt; <span>{product.name}</span>
      </nav>

      {/* Product Main Section */}
      <div className="product-main-container">
        {/* Image & Score */}
        <div className="product-left-column">
          <div className="product-image-container">
            <img src={product.image} alt={product.name} />
            {product.isOrganic && <span className="badge organic">Organic</span>}
          </div>
          <div className="score-wrapper">
            <SmartRiceScore 
              score={product.smartScore} 
              breakdown={product.scoreBreakdown} 
              variety={product.variety} 
            />
          </div>
        </div>

        {/* Details & Action */}
        <div className="product-info-container">
          <h1 className="product-title">{product.name}</h1>
          <p className="product-variety-tag">{product.variety}</p>
          
          <div className="product-rating-reviews">
            <span className="stars">{'⭐'.repeat(Math.floor(product.rating))}{'☆'.repeat(5 - Math.floor(product.rating))}</span>
            <span className="rating-text">{product.rating}</span>
            <span className="reviews-text">({product.reviewsCount} reviews)</span>
          </div>

          <div className="product-price">
            <h2>{formatPrice(product.price)} <span>/ {product.unit || 'kg'}</span></h2>
          </div>

          <p className="product-description">{product.description}</p>

          <div className="product-stock">
            {product.stock > 10 ? (
              <span className="in-stock">In Stock</span>
            ) : product.stock > 0 ? (
              <span className="low-stock">Only {product.stock} left in stock</span>
            ) : (
              <span className="out-of-stock">Out of Stock</span>
            )}
          </div>

          <div className="product-actions">
            <div className="quantity-selector">
              <button onClick={handleDecrease} disabled={quantity <= 1}>-</button>
              <input type="text" value={`${quantity} ${product.unit || 'kg'}`} readOnly />
              <button onClick={handleIncrease} disabled={quantity >= product.stock}>+</button>
            </div>
            
            <div className="action-buttons">
              <button
                type="button"
                className="btn-add-cart"
                onClick={() => addToCart(product, quantity)}
              >
                Add to Cart
              </button>
              <button
                type="button"
                className="btn-buy-now"
                onClick={async () => {
                  await addToCart(product, quantity);
                  navigate('/cart');
                }}
              >
                Buy Now
              </button>
              <button 
                type="button"
                className={`btn-wishlist ${isInWishlist(product.id) ? 'liked' : ''}`}
                onClick={handleWishlistClick}
              >
                {isInWishlist(product.id) ? '❤️ Remove from Wishlist' : '♡ Add to Wishlist'}
              </button>
            </div>
          </div>

          {/* Characteristics & Best Uses */}
          <div className="product-meta-details">
            <div className="meta-card">
              <h3>Grain Characteristics</h3>
              <ul>
                <li><strong>Length:</strong> {product.characteristics.length}</li>
                <li><strong>Aroma:</strong> {product.characteristics.aroma}</li>
                <li><strong>Texture:</strong> {product.characteristics.texture}</li>
              </ul>
            </div>
            <div className="meta-card">
              <h3>Best Uses</h3>
              <div className="tags">
                {product.bestUses.map(use => (
                  <span key={use} className="use-tag">{use}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nutrition Information */}
      <div className="nutrition-section">
        <h2>Nutrition Information <span>(per 100g)</span></h2>
        <div className="nutrition-grid">
          <div className="nutri-item">
            <span className="nutri-label">Calories</span>
            <span className="nutri-val">{product.nutrition.calories}</span>
          </div>
          <div className="nutri-item">
            <span className="nutri-label">Carbs</span>
            <span className="nutri-val">{product.nutrition.carbs}</span>
          </div>
          <div className="nutri-item">
            <span className="nutri-label">Protein</span>
            <span className="nutri-val">{product.nutrition.protein}</span>
          </div>
          <div className="nutri-item">
            <span className="nutri-label">Fiber</span>
            <span className="nutri-val">{product.nutrition.fiber}</span>
          </div>
        </div>
      </div>

      <ProductReviews productId={product.id} />

      {/* Related Products */}
      <div className="related-products">
        <h2>Related Rice Products</h2>
        <div className="products-grid">
          {relatedProducts.map(rp => (
            <ProductCard key={rp.id} product={rp} />
          ))}
        </div>
      </div>
    </div>
  );
}