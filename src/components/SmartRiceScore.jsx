import './SmartRiceScore.css';

export default function SmartRiceScore({ score, breakdown, variety }) {
  // If no breakdown provided, fallback to default calculations
  const displayBreakdown = breakdown || {
    quality: score,
    taste: Math.min(100, score + 2),
    health: Math.max(0, score - 5),
    value: Math.min(100, score + 5),
    popularity: score
  };

  const getScoreColor = (val) => {
    if (val >= 90) return '#4caf50'; // Green
    if (val >= 80) return '#8bc34a'; // Light Green
    if (val >= 70) return '#ffb300'; // Amber/Yellow
    return '#f44336'; // Red
  };

  return (
    <div className="smart-score-card">
      <div className="score-header">
        <div className="score-title">
          <h3>Smart Rice Score</h3>
          <p>{variety} Assessment</p>
        </div>
        <div className="overall-score" style={{ borderColor: getScoreColor(score) }}>
          <span className="score-value" style={{ color: getScoreColor(score) }}>{score}</span>
          <span className="score-max">/100</span>
        </div>
      </div>

      <div className="score-breakdown">
        {Object.entries(displayBreakdown).map(([key, value]) => (
          <div className="breakdown-item" key={key}>
            <div className="breakdown-info">
              <span className="breakdown-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
              <span className="breakdown-value">{value}</span>
            </div>
            <div className="progress-bar-bg">
              <div 
                className="progress-bar-fill" 
                style={{ 
                  width: `${value}%`, 
                  backgroundColor: getScoreColor(value) 
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="score-footer">
        <span className="ai-badge">✨ AI Evaluated</span>
        <span className="info-icon" title="Score is calculated based on grain quality, nutritional value, user reviews, and pricing.">ℹ️</span>
      </div>
    </div>
  );
}
