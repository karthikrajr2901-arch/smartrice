import { useState } from 'react';
import './Calculator.css';

const RICE_TYPES = {
  'Basmati': { ratio: 1.5, yield: 3, tip: 'Soak for 20-30 mins before cooking for extra long, fluffy grains.' },
  'Sona Masuri': { ratio: 2.0, yield: 2.5, tip: 'Rinse 2-3 times to remove excess starch for non-sticky results.' },
  'Ponni': { ratio: 2.5, yield: 3, tip: 'Parboiled rice needs more water and time. Good for everyday meals.' },
  'Brown Rice': { ratio: 2.5, yield: 2.5, tip: 'Soak for at least 30-45 minutes to significantly reduce cooking time.' },
  'Idli Rice': { ratio: 2.0, yield: 2.5, tip: 'Typically soaked for 4-6 hours and ground for batter rather than boiled directly.' }
};

export default function Calculator() {
  const [inputs, setInputs] = useState({
    people: 2,
    mealType: 'Main Course',
    riceType: 'Basmati',
    meals: 1
  });
  
  const [result, setResult] = useState(null);

  const handleCalculate = (e) => {
    e.preventDefault();
    
    const { people, mealType, riceType, meals } = inputs;
    const typeInfo = RICE_TYPES[riceType];
    
    // Base raw cups per person per meal
    let cupsPerPerson = mealType === 'Main Course' ? 0.5 : 0.25;
    
    // Total Raw Cups
    const totalRawCups = cupsPerPerson * people * meals;
    const totalRawGrams = totalRawCups * 185; // approx 185g per cup
    
    // Total Water Cups
    const totalWaterCups = totalRawCups * typeInfo.ratio;
    
    // Total Cooked Cups
    const totalCookedCups = totalRawCups * typeInfo.yield;
    
    // Total Servings (usually 1 serving = 1 cup cooked)
    const totalServings = totalCookedCups;

    setResult({
      rawCups: totalRawCups,
      rawGrams: totalRawGrams,
      waterCups: totalWaterCups,
      cookedCups: totalCookedCups,
      servings: totalServings,
      tip: typeInfo.tip,
      ratio: typeInfo.ratio
    });
  };

  return (
    <div className="calculator-container">
      <div className="calc-header">
        <h1>🧮 Rice Quantity Calculator</h1>
        <p>Never cook too much or too little again. Get exact measurements for your meals.</p>
      </div>

      <div className="calc-layout">
        {/* Input Form */}
        <div className="calc-card input-section">
          <h2>Your Requirements</h2>
          <form onSubmit={handleCalculate} className="calc-form">
            <div className="form-group">
              <label>Number of People</label>
              <input 
                type="number" 
                min="1" 
                value={inputs.people}
                onChange={e => setInputs({...inputs, people: Number(e.target.value)})}
                required
              />
            </div>

            <div className="form-group">
              <label>Meal Type</label>
              <select 
                value={inputs.mealType}
                onChange={e => setInputs({...inputs, mealType: e.target.value})}
              >
                <option value="Main Course">Main Course (Heavy)</option>
                <option value="Side Dish">Side Dish (Light)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Rice Type</label>
              <select 
                value={inputs.riceType}
                onChange={e => setInputs({...inputs, riceType: e.target.value})}
              >
                {Object.keys(RICE_TYPES).map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Number of Meals</label>
              <input 
                type="number" 
                min="1" 
                value={inputs.meals}
                onChange={e => setInputs({...inputs, meals: Number(e.target.value)})}
                required
              />
            </div>

            <button type="submit" className="btn-calculate">Calculate Measure</button>
          </form>
        </div>

        {/* Results Area */}
        <div className="calc-card results-section">
          {result ? (
            <div className="results-content animate-in">
              <h2>Your Perfect Measure</h2>
              
              <div className="measurements-grid">
                <div className="measure-box highlight">
                  <span className="measure-icon">🌾</span>
                  <div className="measure-details">
                    <h4>Raw Rice</h4>
                    <p className="measure-value">{result.rawCups.toFixed(2)} <span>Cups</span></p>
                    <p className="measure-subtext">approx. {Math.round(result.rawGrams)}g</p>
                  </div>
                </div>

                <div className="measure-box">
                  <span className="measure-icon">💧</span>
                  <div className="measure-details">
                    <h4>Water Needed</h4>
                    <p className="measure-value">{result.waterCups.toFixed(2)} <span>Cups</span></p>
                    <p className="measure-subtext">Ratio 1:{result.ratio}</p>
                  </div>
                </div>

                <div className="measure-box">
                  <span className="measure-icon">🍚</span>
                  <div className="measure-details">
                    <h4>Cooked Yield</h4>
                    <p className="measure-value">{result.cookedCups.toFixed(2)} <span>Cups</span></p>
                    <p className="measure-subtext">{Math.round(result.servings)} Standard Servings</p>
                  </div>
                </div>
              </div>

              <div className="helpful-tip">
                <h4>💡 Chef's Tip for {inputs.riceType}</h4>
                <p>{result.tip}</p>
              </div>
            </div>
          ) : (
            <div className="empty-results">
              <span className="empty-icon">⚖️</span>
              <h3>Ready to Calculate</h3>
              <p>Fill in your requirements on the left and click calculate to see the exact measurements.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}