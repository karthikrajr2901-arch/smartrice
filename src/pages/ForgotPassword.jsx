import { useState } from 'react';
import { Link } from 'react-router-dom';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email address is invalid');
    } else {
      setError('');
      setSubmitted(true);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Reset Password</h2>
          <p>We'll send you a link to reset your password</p>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center', margin: '2rem 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✉️</div>
            <h3 style={{ color: 'var(--primary-color)' }}>Check your email</h3>
            <p style={{ color: 'var(--text-light)', lineHeight: '1.6' }}>
              We've sent a password reset link to <br/><strong>{email}</strong>
            </p>
            <Link to="/login" className="btn-auth" style={{ display: 'block', marginTop: '2rem', textDecoration: 'none' }}>
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                className={error ? 'error' : ''}
                placeholder="Enter your registered email"
              />
              {error && <span className="error-message">{error}</span>}
            </div>

            <button type="submit" className="btn-auth">Send Reset Link</button>
          </form>
        )}

        {!submitted && (
          <div className="auth-footer">
            Remember your password? <Link to="/login">Sign in</Link>
          </div>
        )}
      </div>
    </div>
  );
}
