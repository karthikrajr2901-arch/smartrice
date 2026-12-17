import ProductCard from './ProductCard';
import { mockProducts, POPULAR_VARIETY_IDS } from '../data/mockProducts';
import './PopularVarieties.css';

const popularRice = POPULAR_VARIETY_IDS
  .map(id => mockProducts.find(product => product.id === id))
  .filter(Boolean);

export default function PopularVarieties() {
  return (
    <section className="popular-varieties">
      <div className="section-header">
        <h2>Popular Rice Varieties</h2>
        <p>Discover our top-rated rice types for your daily needs.</p>
      </div>
      <div className="products-grid">
        {popularRice.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
