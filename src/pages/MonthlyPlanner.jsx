import { useState } from 'react';
import { mockProducts } from '../data/mockProducts';
import './MonthlyPlanner.css';
import { formatPrice } from '../utils/currency';

const SERVING_SIZES = {
  'Small (60g)': 60,
  'Medium (90g)': 90,
  'Large (120g)': 120
};

export default function MonthlyPlanner() {
  const [inputs, setInputs] = useState({
    familyMembers: 4,
    mealsPerDay: 2,
    days: 30,
    servingSize: 'Medium (90g)',
    selectedVarieties: []
  });

  const [plan, setPlan] = useState(null);

  const handleVarietyToggle = (productId) => {
    setInputs(prev => {
      const isSelected = prev.selectedVarieties.includes(productId);
      if (isSelected) {
        return { ...prev, selectedVarieties: prev.selectedVarieties.filter(id => id !== productId) };
      } else {
        return { ...prev, selectedVarieties: [...prev.selectedVarieties, productId] };
      }
    });
  };

  const handleGeneratePlan = (e) => {
    e.preventDefault();
    if (inputs.selectedVarieties.length === 0) {
      alert("Please select at least one rice variety.");
      return;
    }

    const servingGrams = SERVING_SIZES[inputs.servingSize];
    const totalGrams = inputs.familyMembers * inputs.mealsPerDay * inputs.days * servingGrams;
    const totalKg = totalGrams / 1000;
    
    const weeklyKg = totalKg / (inputs.days / 7);

    // Breakdown evenly among selected varieties
    const kgPerVariety = totalKg / inputs.selectedVarieties.length;
    let totalCost = 0;
    
    const breakdown = inputs.selectedVarieties.map(id => {
      const product = mockProducts.find(p => p.id === id);
      const cost = kgPerVariety * product.price;
      totalCost += cost;
      return {
        ...product,
        allocatedKg: kgPerVariety,
        allocatedCost: cost
      };
    });

    setPlan({
      totalKg,
      weeklyKg,
      totalCost,
      breakdown,
      days: inputs.days
    });
  };

  const handleDownload = () => {
    alert("Downloading PDF Summary... (Mock functionality)");
  };

  const handleAddToCart = () => {
    alert("Added all planned items to cart! (Mock functionality)");
  };

  return (
    <div className="planner-container">
      <div className="planner-header">
        <h1>📅 Monthly Rice Planner</h1>
        <p>Automate your family's rice needs and let us calculate the exact requirement and budget.</p>
      </div>

      <div className="planner-layout">
        {/* Input Form */}
        <div className="planner-card input-section">
          <h2>Household Details</h2>
          <form onSubmit={handleGeneratePlan} className="planner-form">
            <div className="form-grid">
              <div className="form-group">
                <label>Family Members</label>
                <input 
                  type="number" min="1" 
                  value={inputs.familyMembers}
                  onChange={e => setInputs({...inputs, familyMembers: Number(e.target.value)})}
                />
              </div>

              <div className="form-group">
                <label>Rice Meals Per Day</label>
                <input 
                  type="number" min="1" 
                  value={inputs.mealsPerDay}
                  onChange={e => setInputs({...inputs, mealsPerDay: Number(e.target.value)})}
                />
              </div>

              <div className="form-group">
                <label>Number of Days</label>
                <input 
                  type="number" min="7" max="365"
                  value={inputs.days}
                  onChange={e => setInputs({...inputs, days: Number(e.target.value)})}
                />
              </div>

              <div className="form-group">
                <label>Avg. Serving Size</label>
                <select 
                  value={inputs.servingSize}
                  onChange={e => setInputs({...inputs, servingSize: e.target.value})}
                >
                  {Object.keys(SERVING_SIZES).map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="varieties-selection">
              <label>Select Preferred Rice Varieties</label>
              <div className="varieties-grid">
                {mockProducts.slice(0, 6).map(product => (
                  <div 
                    key={product.id} 
                    className={`variety-item ${inputs.selectedVarieties.includes(product.id) ? 'selected' : ''}`}
                    onClick={() => handleVarietyToggle(product.id)}
                  >
                    <div className="variety-check">
                      {inputs.selectedVarieties.includes(product.id) && '✓'}
                    </div>
                    <span>{product.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="btn-generate">Generate Plan</button>
          </form>
        </div>

        {/* Results Area */}
        <div className="planner-card results-section">
          {plan ? (
            <div className="plan-results animate-in">
              <h2>Your Custom Plan</h2>
              
              <div className="summary-cards">
                <div className="summary-card primary">
                  <h4>Total Requirement</h4>
                  <div className="summary-value">{plan.totalKg.toFixed(1)} <span>kg</span></div>
                  <p>For {plan.days} days</p>
                </div>
                <div className="summary-card">
                  <h4>Estimated Cost</h4>
                  <div className="summary-value">{formatPrice(plan.totalCost)}</div>
                  <p>Total budget</p>
                </div>
                <div className="summary-card">
                  <h4>Weekly Burn Rate</h4>
                  <div className="summary-value">{plan.weeklyKg.toFixed(1)} <span>kg</span></div>
                  <p>Per week</p>
                </div>
              </div>

              <div className="breakdown-section">
                <h3>Variety Breakdown</h3>
                <div className="breakdown-list">
                  {plan.breakdown.map(item => (
                    <div className="breakdown-item" key={item.id}>
                      <div className="breakdown-img">
                        <img src={item.image} alt={item.name} />
                      </div>
                      <div className="breakdown-info">
                        <h4>{item.name}</h4>
                        <p>{formatPrice(item.price)} / kg</p>
                      </div>
                      <div className="breakdown-alloc">
                        <span className="alloc-kg">{item.allocatedKg.toFixed(1)} kg</span>
                        <span className="alloc-cost">{formatPrice(item.allocatedCost)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="plan-actions">
                <button className="btn-add-cart" onClick={handleAddToCart}>🛒 Add Plan to Cart</button>
                <button className="btn-download" onClick={handleDownload}>📄 Download PDF Plan</button>
              </div>
            </div>
          ) : (
            <div className="empty-plan">
              <span className="empty-icon">📝</span>
              <h3>No Plan Generated</h3>
              <p>Fill out your household details on the left and select your favorite rice varieties to generate a customized monthly plan.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}