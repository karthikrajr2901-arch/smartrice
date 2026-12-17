import { useState } from 'react';
import { Link } from 'react-router-dom';
import { mockProducts } from '../data/mockProducts';
import { useCart } from '../context/CartContext';
import './RecipeAI.css';
import { formatPrice } from '../utils/currency';

const RECIPES = [
  { name: 'Biryani', icon: '🥘' },
  { name: 'Fried Rice', icon: '🥡' },
  { name: 'Pongal', icon: '🍲' },
  { name: 'Lemon Rice', icon: '🍋' },
  { name: 'Curd Rice', icon: '🥣' },
  { name: 'Pulao', icon: '🍚' },
  { name: 'Idli', icon: '☁️' },
  { name: 'Dosa', icon: '🥞' }
];

export default function RecipeAI() {
  const { addToCart } = useCart();
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  const handleSelectRecipe = (recipe) => {
    setSelectedRecipe(recipe);
    setIsProcessing(true);

    // Mock AI calculation
    setTimeout(() => {
      let results = [];
      const r = recipe.name;

      mockProducts.forEach(product => {
        let matchScore = 50; // base score
        let reason = '';
        let v = product.variety;

        if (r === 'Biryani') {
          if (v === 'Basmati') { matchScore = 98; reason = 'Long, distinct grains that absorb spices perfectly.'; }
          else if (v === 'Seeraga Samba') { matchScore = 95; reason = 'Traditional choice for authentic South Indian biryani.'; }
          else { matchScore = 40; }
        }
        else if (r === 'Fried Rice') {
          if (v === 'Basmati') { matchScore = 95; reason = 'Non-sticky grains keep the fried rice light and separated.'; }
          else if (v === 'Sona Masuri') { matchScore = 80; reason = 'Good everyday alternative for home-style fried rice.'; }
          else { matchScore = 45; }
        }
        else if (r === 'Pongal') {
          if (v === 'Sona Masuri' || v === 'Ponni') { matchScore = 92; reason = 'Soft texture that meshes perfectly with moong dal.'; }
          else if (v === 'Brown Rice') { matchScore = 75; reason = 'A healthy, fiber-rich twist to traditional pongal.'; }
          else { matchScore = 40; }
        }
        else if (r === 'Lemon Rice') {
          if (v === 'Sona Masuri') { matchScore = 90; reason = 'Perfect balance of softness and separation for lemon rice.'; }
          else if (v === 'Ponni') { matchScore = 85; reason = 'Holds tangy flavors very well.'; }
          else if (v === 'Basmati') { matchScore = 75; reason = 'Gives a premium, long-grain texture to the dish.'; }
          else { matchScore = 50; }
        }
        else if (r === 'Curd Rice') {
          if (v === 'Sona Masuri' || v === 'Ponni') { matchScore = 95; reason = 'Mashes easily for that creamy, comforting curd rice texture.'; }
          else if (v === 'Idli Rice') { matchScore = 80; reason = 'Short grains create a very soft, creamy consistency.'; }
          else { matchScore = 30; }
        }
        else if (r === 'Pulao') {
          if (v === 'Basmati') { matchScore = 96; reason = 'Aromatic long grains elevate the pulao experience.'; }
          else if (v === 'Seeraga Samba') { matchScore = 88; reason = 'Adds a distinct, earthy aroma to vegetable pulao.'; }
          else if (v === 'Sona Masuri') { matchScore = 70; reason = 'Good for a homestyle, subtle pulao.'; }
          else { matchScore = 40; }
        }
        else if (r === 'Idli') {
          if (v === 'Idli Rice') { matchScore = 99; reason = 'Specifically milled for the fluffiest, softest idlis.'; }
          else if (v === 'Sona Masuri') { matchScore = 70; reason = 'Usable for batter in a pinch, though less fluffy.'; }
          else { matchScore = 20; }
        }
        else if (r === 'Dosa') {
          if (v === 'Idli Rice') { matchScore = 98; reason = 'Creates the perfect crispy yet soft dosa batter.'; }
          else if (v === 'Sona Masuri') { matchScore = 85; reason = 'Makes excellent crispy dosas for everyday eating.'; }
          else if (v === 'Brown Rice') { matchScore = 80; reason = 'Nutritious option for healthy, earthy-tasting dosas.'; }
          else { matchScore = 30; }
        }

        // Add some jitter for realism based on smartScore
        matchScore = Math.min(99, matchScore + (product.smartScore > 90 ? 1 : 0));

        if (matchScore > 50) {
          results.push({ ...product, matchPercentage: matchScore, reason });
        }
      });

      // Sort by match percentage
      results.sort((a, b) => b.matchPercentage - a.matchPercentage);
      
      setRecommendations(results.slice(0, 3));
      setIsProcessing(false);
    }, 1200);
  };

  return (
    <div className="recipe-ai-container">
      <div className="recipe-ai-header">
        <div className="ai-icon-pulse">🧠</div>
        <h1>Recipe AI</h1>
        <p>Select a dish, and our AI will pair it with the perfect rice.</p>
      </div>

      <div className="recipe-ai-layout">
        {/* Left Side: Recipe Grid */}
        <div className="recipe-selection-area">
          <h2>Select Your Recipe</h2>
          <div className="recipes-grid">
            {RECIPES.map(recipe => (
              <button 
                key={recipe.name} 
                className={`recipe-card ${selectedRecipe?.name === recipe.name ? 'active' : ''}`}
                onClick={() => handleSelectRecipe(recipe)}
              >
                <span className="recipe-icon">{recipe.icon}</span>
                <span className="recipe-name">{recipe.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Results */}
        <div className="ai-results-area">
          {!selectedRecipe && !isProcessing && (
            <div className="empty-state">
              <span className="empty-icon">🍽️</span>
              <h3>Waiting for your recipe...</h3>
              <p>Select a dish from the left to get AI-powered recommendations.</p>
            </div>
          )}

          {isProcessing && (
            <div className="processing-state">
              <div className="scanner-line"></div>
              <div className="ai-brain-processing">🤖</div>
              <h3>Analyzing flavor profiles for {selectedRecipe.name}...</h3>
              <p>Matching grain length, starch content, and aroma.</p>
            </div>
          )}

          {selectedRecipe && !isProcessing && recommendations.length > 0 && (
            <div className="recommendations-display animate-in">
              <h2>Recommended Rice for {selectedRecipe.name}</h2>
              <div className="ai-recs-list">
                {recommendations.map((item, idx) => (
                  <div className={`ai-rec-card ${idx === 0 ? 'best-match' : ''}`} key={item.id}>
                    {idx === 0 && <div className="badge-best">🥇 Top Recommendation</div>}
                    
                    <div className="rec-info-top">
                      <div className="rec-image-small">
                        <img src={item.image} alt={item.name} />
                      </div>
                      <div className="rec-title-group">
                        <h3>{item.name}</h3>
                        <span className="rec-percentage">{item.matchPercentage}% Match</span>
                      </div>
                    </div>
                    
                    <p className="rec-reason-text"><strong>AI Says:</strong> {item.reason}</p>
                    
                    <div className="rec-meta">
                      <span className="rec-price">{formatPrice(item.price)} / kg</span>
                      <span className="rec-score">⭐ Smart Score: {item.smartScore}</span>
                    </div>
                    
                    <div className="rec-buttons">
                      <button type="button" className="btn-cart" onClick={() => addToCart(item, 1)}>Add to Cart</button>
                      <Link to={`/product/${item.id}`} className="btn-view-details">View</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}