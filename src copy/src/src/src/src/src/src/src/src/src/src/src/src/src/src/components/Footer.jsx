import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-brand">
          <h2>🌾 SmartRice</h2>
          <p>The smartest way to buy premium quality rice for your family, backed by AI.</p>
        </div>
        
        <div className="footer-links">
          <h3>Quick Links</h3>
          <ul>
            <li><Link to="/marketplace">Marketplace</Link></li>
            <li><Link to="/ai-finder">AI Finder</Link></li>
            <li><Link to="/recipe-ai">Recipe AI</Link></li>
            <li><Link to="/rice-scanner">Rice Scanner</Link></li>
          </ul>
        </div>

        <div className="footer-contact">
          <h3>Contact Us</h3>
          <p>support@smartrice.com</p>
          <p>+1 (800) 123-RICE</p>
        </div>
      </div>
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} SmartRice Marketplace. All rights reserved.</p>
      </div>
    </footer>
  );
}
