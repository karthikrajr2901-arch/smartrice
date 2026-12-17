import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import './Navbar.css';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const { cartCount } = useCart();
  const navigate = useNavigate();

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
        <Link to="/monthly-planner" onClick={() => setIsOpen(false)} className="planner-nav-highlight">Monthly Planner</Link>
      </div>

      <div className="navbar-actions" style={{ position: 'relative', zIndex: 9999 }}>
        <button 
          type="button" 
          className="nav-icon theme-toggle-btn" 
          onClick={toggleTheme}
          title="Toggle Dark Mode"
        >
          {isDarkMode ? '☀️' : '🌙'}
        </button>
        
        <Link 
          to="/cart" 
          className="nav-icon" 
          title="Cart"
          style={{ position: 'relative' }}
          onClick={() => setIsOpen(false)}
        >
          🛒
          {cartCount > 0 && <span className="badge">{cartCount}</span>}
        </Link>
        
        {user ? (
          <Link to={user.role === 'admin' ? '/admin' : '/profile'} className="login-btn" onClick={() => setIsOpen(false)}>
            👤 {user.name ? user.name.split(' ')[0] : 'Profile'}
          </Link>
        ) : (
          <div className="auth-buttons">
            <Link to="/login" className="login-btn btn-outline" onClick={() => setIsOpen(false)}>Login</Link>
            <Link to="/register" className="login-btn" onClick={() => setIsOpen(false)}>Sign Up</Link>
          </div>
        )}
      </div>
      
      <div className="hamburger" onClick={() => setIsOpen(!isOpen)}>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </nav>
  );
}
