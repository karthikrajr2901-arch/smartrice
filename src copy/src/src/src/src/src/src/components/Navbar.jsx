import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="navbar-container">
      <div className="navbar-logo">
        <Link to="/">🌾 SmartRice</Link>
      </div>
      
      <div className={`navbar-links ${isOpen ? 'active' : ''}`}>
        <Link to="/" onClick={() => setIsOpen(false)}>Home</Link>
        <Link to="/marketplace" onClick={() => setIsOpen(false)}>Marketplace</Link>
        <Link to="/ai-finder" onClick={() => setIsOpen(false)}>AI Finder</Link>
        <Link to="/recipe-ai" onClick={() => setIsOpen(false)}>Recipe AI</Link>
        <Link to="/rice-scanner" onClick={() => setIsOpen(false)}>Rice Scanner</Link>
        <Link to="/calculator" onClick={() => setIsOpen(false)}>Calculator</Link>
        <Link to="/cart" onClick={() => setIsOpen(false)}>Cart 🛒</Link>
        <Link to="/login" className="login-btn" onClick={() => setIsOpen(false)}>Login</Link>
      </div>
      
      <div className="hamburger" onClick={() => setIsOpen(!isOpen)}>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </nav>
  );
}
