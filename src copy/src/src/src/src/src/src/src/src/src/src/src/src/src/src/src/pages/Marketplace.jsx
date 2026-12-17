import { useState, useMemo } from 'react';
import ProductCard from '../components/ProductCard';
import { mockProducts } from '../data/mockProducts';
import './Marketplace.css';

const CATEGORIES = ['All', 'Basmati', 'Ponni', 'Brown Rice', 'Sona Masuri', 'Idli Rice', 'Seeraga Samba'];
const SORT_OPTIONS = [
  { label: 'Popularity', value: 'popularity' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Rating', value: 'rating' }
];

export default function Marketplace() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(10);
  const [minRating, setMinRating] = useState(0);
  const [isOrganicOnly, setIsOrganicOnly] = useState(false);
  const [sortBy, setSortBy] = useState('popularity');

  const filteredAndSortedProducts = useMemo(() => {
    let result = mockProducts.filter(product => {
      // Search filter
      if (searchQuery && !product.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      // Category filter
      if (selectedCategory !== 'All' && product.variety !== selectedCategory) return false;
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
        default: return b.popularity - a.popularity;
      }
    });

    return result;
  }, [searchQuery, selectedCategory, maxPrice, minRating, isOrganicOnly, sortBy]);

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
              {CATEGORIES.map(cat => (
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
            <h3>Max Price: ${maxPrice}</h3>
            <input 
              type="range" 
              min="1" max="20" step="0.5" 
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

          {filteredAndSortedProducts.length > 0 ? (
            <div className="products-grid">
              {filteredAndSortedProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="no-results">
              <h3>No products found</h3>
              <p>Try adjusting your filters or search query.</p>
              <button 
                className="clear-filters-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setMaxPrice(10);
                  setMinRating(0);
                  setIsOrganicOnly(false);
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}