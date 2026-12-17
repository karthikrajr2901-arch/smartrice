import { Link } from 'react-router-dom';
import './Hero.css';

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <h1>The Smarter Way to Choose Your Rice</h1>
        <p>Tell us what you're cooking. We'll help you choose the right rice.</p>
        <div className="hero-buttons">
          <Link to="/marketplace" className="btn-primary">Find My Rice</Link>
          <Link to="/ai-finder" className="btn-secondary">Ask AI ✨</Link>
        </div>
      </div>
    </section>
  );
}
