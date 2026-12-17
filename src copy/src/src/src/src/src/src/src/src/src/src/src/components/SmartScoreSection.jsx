import './SmartScoreSection.css';

export default function SmartScoreSection() {
  return (
    <section className="smart-score-section">
      <div className="score-container">
        <div className="score-badge">
          <span>98</span>
        </div>
        <div className="score-content">
          <h2>What is the Smart Rice Score?</h2>
          <p>We evaluate every batch of rice using advanced AI algorithms analyzing grain length, moisture content, nutritional value, and aroma profile.</p>
          <ul>
            <li>✅ Guaranteed Authenticity</li>
            <li>✅ Nutritional Grading</li>
            <li>✅ Texture & Aroma Check</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
