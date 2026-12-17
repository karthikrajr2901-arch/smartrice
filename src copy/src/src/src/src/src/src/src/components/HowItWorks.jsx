import './HowItWorks.css';

export default function HowItWorks() {
  return (
    <section className="how-it-works">
      <div className="section-header">
        <h2>How It Works</h2>
        <p>Simple steps to get the best rice for your family.</p>
      </div>
      <div className="steps-container">
        <div className="step">
          <div className="step-number">1</div>
          <h3>Ask AI or Browse</h3>
          <p>Use our intelligent finder or browse our marketplace to find your preferred rice.</p>
        </div>
        <div className="step-connector"></div>
        <div className="step">
          <div className="step-number">2</div>
          <h3>Check Smart Score</h3>
          <p>Verify quality through our proprietary Smart Rice Score for every product.</p>
        </div>
        <div className="step-connector"></div>
        <div className="step">
          <div className="step-number">3</div>
          <h3>Direct Farm Delivery</h3>
          <p>Get authentic, premium quality rice delivered straight to your doorstep.</p>
        </div>
      </div>
    </section>
  );
}
