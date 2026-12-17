import './Features.css';

const featuresList = [
  {
    icon: '🔍',
    title: 'Rice Scanner',
    desc: 'Scan your rice grains using your camera to identify quality and type.'
  },
  {
    icon: '🍲',
    title: 'Recipe AI',
    desc: 'Input your dish, and AI recommends the perfect rice to match.'
  },
  {
    icon: '📅',
    title: 'Monthly Planner',
    desc: 'Automate your monthly rice delivery based on household consumption.'
  },
  {
    icon: '🧮',
    title: 'Calculator',
    desc: 'Calculate exactly how much rice you need per meal or per month.'
  }
];

export default function Features() {
  return (
    <section className="features-section">
      <div className="section-header">
        <h2>Smart Features</h2>
        <p>Experience the future of buying rice with our intelligent tools.</p>
      </div>
      <div className="features-grid">
        {featuresList.map((feature, idx) => (
          <div className="feature-card" key={idx}>
            <div className="feature-icon">{feature.icon}</div>
            <h3>{feature.title}</h3>
            <p>{feature.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
