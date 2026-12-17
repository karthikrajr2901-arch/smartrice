import { Link } from 'react-router-dom';
import './AIRecommendation.css';

export default function AIRecommendation() {
  return (
    <section className="ai-section">
      <div className="ai-content">
        <h2>Not sure which rice to pick?</h2>
        <p>Let our AI Assistant find the perfect match for your recipe, diet, and preferences.</p>
        <Link to="/ai-finder" className="btn-ai">Try AI Finder ✨</Link>
      </div>
      <div className="ai-image">
        <img src="https://images.unsplash.com/photo-1620662754668-3bb0062b08fa?auto=format&fit=crop&w=600&q=80" alt="AI finding rice" />
      </div>
    </section>
  );
}
