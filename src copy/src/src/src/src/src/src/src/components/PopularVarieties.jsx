import ProductCard from './ProductCard';
import './PopularVarieties.css';

const popularRice = [
  {
    id: 1,
    name: 'Premium Basmati Rice',
    price: 4.5,
    rating: 4.8,
    smartScore: 95,
    image: 'https://images.unsplash.com/photo-1590301157890-4810ed35a0ce?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 2,
    name: 'Sona Masuri',
    price: 3.2,
    rating: 4.6,
    smartScore: 88,
    image: 'https://images.unsplash.com/photo-1613554471926-e2cd835c2b3e?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 3,
    name: 'Organic Brown Rice',
    price: 5.0,
    rating: 4.9,
    smartScore: 98,
    image: 'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 4,
    name: 'Ponni Boiled Rice',
    price: 3.0,
    rating: 4.5,
    smartScore: 85,
    image: 'https://images.unsplash.com/photo-1588825227845-db43b4f6e431?auto=format&fit=crop&w=600&q=80'
  }
];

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
