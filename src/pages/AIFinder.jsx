import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { mockProducts } from '../data/mockProducts';
import { ProductAPI, AiAPI } from '../services/api';
import { useCart } from '../context/CartContext';
import './AIFinder.css';
import { formatPrice } from '../utils/currency';

const DISH_OPTIONS = ['Biryani', 'Fried Rice', 'Pongal', 'Idli', 'Dosa', 'Daily Meals', 'Pulao', 'Other'];
const PRIORITY_OPTIONS = ['Taste', 'Health', 'Budget', 'Premium Quality'];

export default function AIFinder() {
  const { addToCart } = useCart();
  const [step, setStep] = useState(1);
  const [products, setProducts] = useState(mockProducts);
  const [answers, setAnswers] = useState({
    dish: '',
    priority: '',
    people: '',
    budget: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    let isMounted = true;
    async function loadProducts() {
      const { data, error } = await ProductAPI.getAll();
      if (isMounted && !error && Array.isArray(data) && data.length > 0) {
        setProducts(data);
      }
    }
    loadProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleNext = () => setStep(prev => prev + 1);
  const handleBack = () => setStep(prev => prev - 1);

  const calculateRecommendations = async () => {
    setIsProcessing(true);

    const { data, error } = await AiAPI.getRecommendations(answers);
    if (!error && Array.isArray(data?.recommendations) && data.recommendations.length > 0) {
      setRecommendations(data.recommendations);
      setIsProcessing(false);
      setStep(5);
      return;
    }

    setTimeout(() => {
      let results = [];
      const budgetLimit = parseFloat(answers.budget) || 150;
      
      products.forEach(product => {
        let matchScore = 60; // base score
        let reason = '';
        const desc = (product.description || '').toLowerCase();
        const cat = (product.category || '').toLowerCase();

        // Dish rules
        const d = answers.dish;
        if ((d === 'Biryani' || d === 'Pulao') && (product.variety === 'Basmati' || product.variety === 'Seeraga Samba' || desc.includes(d.toLowerCase()))) {
          matchScore += 20;
          reason = `Perfect grain structure for ${d}. `;
        } else if ((d === 'Idli' || d === 'Dosa') && (product.variety === 'Idli Rice' || desc.includes(d.toLowerCase()))) {
          matchScore += 25;
          reason = `Milled specifically for perfect ${d} batter. `;
        } else if ((d === 'Pongal' || d === 'Daily Meals') && (product.variety === 'Sona Masuri' || product.variety === 'Ponni' || desc.includes(d.toLowerCase()))) {
          matchScore += 20;
          reason = `Ideal texture for everyday ${d}. `;
        } else if (d === 'Fried Rice' && (product.variety === 'Basmati' || desc.includes('fried rice'))) {
          matchScore += 15;
          reason = 'Non-sticky grains ideal for Fried Rice. ';
        } else if (d && (desc.includes(d.toLowerCase()) || cat.includes(d.toLowerCase()))) {
          matchScore += 18;
          reason = `Well suited for ${d}. `;
        }

        // Priority rules
        const p = answers.priority;
        if (p === 'Health' && (product.isOrganic || product.variety === 'Brown Rice' || cat.includes('organic') || desc.includes('health') || desc.includes('fiber'))) {
          matchScore += 15;
          reason += 'Aligns with your health goals. ';
        } else if (p === 'Budget' && product.price <= 75) {
          matchScore += 15;
          reason += 'Great value for money. ';
        } else if (p === 'Premium Quality' && (product.price >= 110 || product.smartScore >= 95)) {
          matchScore += 15;
          reason += 'Premium selected quality. ';
        } else if (p === 'Taste' && (product.scoreBreakdown?.taste >= 90 || product.rating >= 4.5)) {
          matchScore += 10;
          reason += 'Highly rated for taste. ';
        }

        // Budget rule
        if (product.price <= budgetLimit) {
          matchScore += 5;
        } else {
          matchScore -= 20; // Penalize if over budget
        }

        // Cap score at 99
        matchScore = Math.min(99, Math.max(10, matchScore));

        if (matchScore > 50) {
          results.push({
            ...product,
            matchPercentage: matchScore,
            reason: reason || 'A versatile choice for your needs.'
          });
        }
      });

      // Sort by match percentage
      results.sort((a, b) => b.matchPercentage - a.matchPercentage);
      
      setRecommendations(results.slice(0, 3)); // Top 3
      setIsProcessing(false);
      setStep(5);
    }, 800);
  };

  return (
    <div className="ai-finder-container">
      <div className="ai-finder-header">
        <h1>✨ AI Rice Finder</h1>
        <p>Let our smart assistant find the perfect rice for your needs.</p>
      </div>

      <div className="ai-finder-card">
        {/* Progress Bar */}
        {step < 5 && (
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${(step / 4) * 100}%` }}
            ></div>
          </div>
        )}

        {/* Step 1: Dish */}
        {step === 1 && (
          <div className="step-content animate-in">
            <h2>What are you cooking?</h2>
            <div className="options-grid">
              {DISH_OPTIONS.map(dish => (
                <button 
                  key={dish}
                  className={`option-btn ${answers.dish === dish ? 'selected' : ''}`}
                  onClick={() => setAnswers({...answers, dish})}
                >
                  {dish}
                </button>
              ))}
            </div>
            <button 
              className="next-btn" 
              onClick={handleNext} 
              disabled={!answers.dish}
            >
              Next
            </button>
          </div>
        )}

        {/* Step 2: Priority */}
        {step === 2 && (
          <div className="step-content animate-in">
            <h2>What is your priority?</h2>
            <div className="options-grid">
              {PRIORITY_OPTIONS.map(priority => (
                <button 
                  key={priority}
                  className={`option-btn ${answers.priority === priority ? 'selected' : ''}`}
                  onClick={() => setAnswers({...answers, priority})}
                >
                  {priority}
                </button>
              ))}
            </div>
            <div className="nav-buttons">
              <button className="back-btn" onClick={handleBack}>Back</button>
              <button 
                className="next-btn" 
                onClick={handleNext} 
                disabled={!answers.priority}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 3: People */}
        {step === 3 && (
          <div className="step-content animate-in">
            <h2>How many people are you cooking for?</h2>
            <div className="input-group">
              <input 
                type="number" 
                min="1" 
                placeholder="e.g. 4"
                value={answers.people}
                onChange={(e) => setAnswers({...answers, people: e.target.value})}
              />
              <span className="input-suffix">people</span>
            </div>
            <div className="nav-buttons">
              <button className="back-btn" onClick={handleBack}>Back</button>
              <button 
                className="next-btn" 
                onClick={handleNext} 
                disabled={!answers.people || answers.people <= 0}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Budget */}
        {step === 4 && (
          <div className="step-content animate-in">
            <h2>What is your budget per kg? (₹)</h2>
            <div className="input-group">
              <span className="input-prefix">₹</span>
              <input 
                type="number" 
                min="20" 
                step="5"
                placeholder="e.g. 100"
                value={answers.budget}
                onChange={(e) => setAnswers({...answers, budget: e.target.value})}
              />
            </div>
            <div className="nav-buttons">
              <button className="back-btn" onClick={handleBack}>Back</button>
              <button 
                className="submit-btn" 
                onClick={calculateRecommendations} 
                disabled={!answers.budget || answers.budget <= 0 || isProcessing}
              >
                {isProcessing ? 'Thinking...' : 'Find My Rice ✨'}
              </button>
            </div>
          </div>
        )}

        {/* Processing Animation */}
        {isProcessing && (
          <div className="processing-overlay">
            <div className="spinner"></div>
            <p>Analyzing recipes, checking stock, and consulting AI models...</p>
          </div>
        )}

        {/* Step 5: Results */}
        {step === 5 && !isProcessing && (
          <div className="results-content animate-in">
            <h2>We found your perfect match!</h2>
            <p className="results-subtitle">Based on your recipe ({answers.dish}) and priority ({answers.priority}).</p>
            
            <div className="recommendations-list">
              {recommendations.length > 0 ? (
                recommendations.map((item, idx) => (
                  <div className={`recommendation-card ${idx === 0 ? 'top-match' : ''}`} key={item.id}>
                    {idx === 0 && <div className="top-match-badge">🥇 Best Match</div>}
                    
                    <div className="rec-image">
                      <img src={item.image} alt={item.name} />
                      <div className="match-percentage">{item.matchPercentage}% Match</div>
                    </div>
                    
                    <div className="rec-details">
                      <h3>{item.name}</h3>
                      <p className="rec-reason"><strong>Why:</strong> {item.reason}</p>
                      
                      <div className="rec-metrics">
                        <span className="rec-price">{formatPrice(item.price)}/kg</span>
                        <span className="rec-score">⭐ Smart Score: {item.smartScore}</span>
                      </div>
                      
                      <div className="rec-actions">
                        <button type="button" className="btn-add" onClick={() => addToCart(item, 1)}>Add to Cart</button>
                        <Link to={`/product/${item.id}`} className="btn-view">View Product</Link>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-matches">
                  <h3>No exact matches found</h3>
                  <p>Try increasing your budget or changing your priorities.</p>
                </div>
              )}
            </div>

            <button 
              className="reset-btn" 
              onClick={() => {
                setStep(1);
                setAnswers({ dish: '', priority: '', people: '', budget: '' });
                setRecommendations([]);
              }}
            >
              Start Over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}