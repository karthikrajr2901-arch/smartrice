import { useState, useEffect, useMemo } from 'react';
import ProductCard from '../components/ProductCard';
import { ProductAPI, subscribeToRealtimeEvents } from '../services/api';
import { formatPrice } from '../utils/currency';
import './Marketplace.css';

const DEFAULT_CATEGORIES = ['All', 'Rice Chippam', 'Basmati', 'Ponni', 'Brown Rice', 'Sona Masuri', 'Organic Rice', 'Idli Rice', 'Seeraga Samba'];
const SORT_OPTIONS = [
  { label: 'Popularity', value: 'popularity' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Rating', value: 'rating' }
];

export default function Marketplace() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(200);
  const [priceSliderMax, setPriceSliderMax] = useState(200);
  const [minRating, setMinRating] = useState(0);
  const [isOrganicOnly, setIsOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState('popularity');

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      const { data, error } = await ProductAPI.getAll();

      if (error) {
        setError(error);
      } else {
        const list = data || [];
        setProducts(list);
        const highestPrice = list.reduce((max, p) => Math.max(max, Number(p.price) || 0), 200);
        const ceilMax = Math.ceil(highestPrice);
        setPriceSliderMax(ceilMax);
        setMaxPrice(ceilMax);
      }
      setLoading(false);
    }
    loadProducts();
  }, []);

  useEffect(() => {
    return subscribeToRealtimeEvents({
      stock_updated: (payload) => {
        if (!Array.isArray(payload?.updates)) return;
        setProducts((prev) =>
          prev.map((p) => {
            const match = payload.updates.find((u) => String(u.id) === String(p.id));
            return match ? { ...p, stock: match.stock ?? p.stock, price: match.price ?? p.price } : p;
          })
        );
      },
    });
  }, []);

  const categories = useMemo(() => {
    const extra = new Set();
    products.forEach((p) => {
      if (p.variety && !DEFAULT_CATEGORIES.includes(p.variety)) extra.add(p.variety);
      if (p.category && !DEFAULT_CATEGORIES.includes(p.category)) extra.add(p.category);
    });
    return [...DEFAULT_CATEGORIES, ...extra];
  }, [products]);

  const filteredAndSortedProducts = useMemo(() => {
    let result = products.filter(product => {
      // Search filter (name, variety, or category)
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = product.name?.toLowerCase().includes(q);
        const matchesVariety = product.variety?.toLowerCase().includes(q);
        const matchesCategory = product.category?.toLowerCase().includes(q);
        if (!matchesName && !matchesVariety && !matchesCategory) return false;
      }
      // Category filter
      if (selectedCategory === 'Organic Rice') {
        if (!product.isOrganic && product.category !== 'Organic Rice') return false;
      } else if (
        selectedCategory !== 'All' &&
        product.variety !== selectedCategory &&
        product.category !== selectedCategory
      ) {
        return false;
      }
      // Price filter
      if (product.price > maxPrice) return false;
      // Rating filter
      if (product.rating < minRating) return false;
      // Organic filter
      if (isOrganicOnly && !product.isOrganic) return false;
      return true;
    });

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'price_asc': return a.price - b.price;
        case 'price_desc': return b.price - a.price;
        case 'rating': return b.rating - a.rating;
        case 'popularity': 
        default: return (b.popularity || 0) - (a.popularity || 0);
      }
    });

    return result;
  }, [products, searchQuery, selectedCategory, maxPrice, minRating, isOrganicOnly, sortBy]);

  return (
    <div className="marketplace-container">
      <div className="marketplace-header">
        <h1>Rice Marketplace</h1>
        <p>Find the perfect rice for your next meal</p>
      </div>

      <div className="marketplace-layout">
        {/* Sidebar Filters */}
        <aside className="filters-sidebar">
          <div className="filter-group">
            <h3>Search</h3>
            <input 
              type="text" 
              placeholder="Search rice..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-group">
            <h3>Category</h3>
            <ul className="category-list">
              {categories.map(cat => (
                <li 
                  key={cat} 
                  className={selectedCategory === cat ? 'active' : ''}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </li>
              ))}
            </ul>
          </div>

          <div className="filter-group">
            <h3>Max Price: {formatPrice(maxPrice)}</h3>
            <input 
              type="range" 
              min="20" max={priceSliderMax} step="25" 
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="price-slider"
            />
          </div>

          <div className="filter-group">
            <h3>Minimum Rating: {minRating}★</h3>
            <input 
              type="range" 
              min="0" max="5" step="0.5" 
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="price-slider"
            />
          </div>

          <div className="filter-group checkbox-group">
            <label>
              <input 
                type="checkbox" 
                checked={isOrganicOnly}
                onChange={(e) => setIsOrganicOnly(e.target.checked)}
              />
              Organic Only
            </label>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="marketplace-main">
          <div className="marketplace-controls">
            <span className="results-count">
              Showing {filteredAndSortedProducts.length} results
            </span>
            <div className="sort-control">
              <label htmlFor="sort">Sort by: </label>
              <select 
                id="sort" 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
              >
                {SORT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Product Grid */}
          <div className="product-grid">
            {loading ? (
              <div className="loading-state">
                <p>Loading products from server...</p>
              </div>
            ) : error ? (
              <div className="error-state">
                <p>Failed to load products: {error}</p>
              </div>
            ) : filteredAndSortedProducts.length > 0 ? (
              filteredAndSortedProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))
            ) : (
              <div className="empty-state">
                <h3>No rice found</h3>
                <p>Try adjusting your filters or search query.</p>
                <button 
                  className="clear-filters-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setMaxPrice(priceSliderMax);
                    setMinRating(0);
                    setIsOrganicOnly(false);
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}