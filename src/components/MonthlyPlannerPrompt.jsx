import { Link } from 'react-router-dom';
import './MonthlyPlannerPrompt.css';

export default function MonthlyPlannerPrompt() {
  return (
    <section className="planner-prompt-section">
      <div className="planner-prompt-container">
        <div className="planner-content">
          <h2>📅 Never Run Out of Rice Again!</h2>
          <p>
            Tired of last-minute grocery runs? Use our <strong>Smart Monthly Planner</strong> to automatically calculate exactly how much rice your family needs based on your daily meals and portion sizes.
          </p>
          <div className="planner-benefits">
            <span>✔️ Accurate AI Calculations</span>
            <span>✔️ Cost Estimation</span>
            <span>✔️ Mixed Variety Support</span>
          </div>
          <Link to="/monthly-planner" className="btn-planner">
            Try the Monthly Planner
          </Link>
        </div>
        <div className="planner-visual">
          <div className="planner-card-mock">
            <div className="mock-header">Family Rice Plan</div>
            <div className="mock-row"><span>Family Size:</span> <strong>4 People</strong></div>
            <div className="mock-row"><span>Requirement:</span> <strong>12.5 kg</strong></div>
            <div className="mock-row"><span>Est. Budget:</span> <strong>₹850.00</strong></div>
            <div className="mock-bar"></div>
          </div>
        </div>
      </div>
    </section>
  );
}
