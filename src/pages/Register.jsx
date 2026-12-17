import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthAPI } from '../services/api';
import './Auth.css';
import './Register.css'; // Extra styles specifically for Register

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    password: '', 
    confirmPassword: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    agreeTerms: false
  });
  
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, loading, success, error
  const [apiError, setApiError] = useState('');

  const validate = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) newErrors.name = 'Full Name is required';
    
    if (!formData.email) {
      newErrors.email = 'Email Address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Valid email format is required';
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone Number is required';
    } else if (!/^\d{10,15}$/.test(formData.phone.replace(/[\s-()]/g, ''))) {
      newErrors.phone = 'Valid phone number is required';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      if (formData.password.length < 8) {
        newErrors.password = 'Password must contain at least 8 characters';
      } else if (!/[A-Z]/.test(formData.password)) {
        newErrors.password = 'Password must contain at least one uppercase letter';
      } else if (!/\d/.test(formData.password)) {
        newErrors.password = 'Password must contain at least one number';
      }
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm Password is required';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    }

    if (!formData.agreeTerms) {
      newErrors.agreeTerms = 'You must agree to the Terms & Conditions and Privacy Policy';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (apiError) setApiError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    
    setStatus('loading');
    setApiError('');
    
    const { data, error, status: httpStatus } = await AuthAPI.register({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode
    });

    if (error || !data?.user) {
      setStatus('error');
      if (httpStatus === 409) {
        setApiError(error || 'This email is already registered. Please login.');
      } else if (error === 'Failed to fetch') {
        setApiError('Unable to reach the server. Please make sure the backend is running.');
      } else {
        setApiError(error || 'Failed to register. Please try again.');
      }
    } else {
      setStatus('success');
      // Delay navigation so user can read success message
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    }
  };

  const isSubmitting = status === 'loading' || status === 'success';

  return (
    <div className="auth-container register-container">
      <div className="auth-card register-card">
        <div className="auth-header">
          <div className="register-logo-icon">🌾</div>
          <h2>Create your SmartRice account</h2>
          <p>Join SmartRice Marketplace & AI and discover smarter ways to choose and buy rice.</p>
        </div>

        {apiError && <div className="api-error-banner">{apiError}</div>}
        {status === 'success' && <div className="api-success-banner">Account created successfully! Redirecting...</div>}

        <form onSubmit={handleSubmit} className="auth-form register-form">
          <div className="form-row">
            <div className="form-group full-width">
              <label>Full Name *</label>
              <input 
                type="text" name="name" 
                value={formData.name} onChange={handleChange}
                className={errors.name ? 'error' : ''}
                placeholder="Enter your full name"
                disabled={isSubmitting}
              />
              {errors.name && <span className="error-message">{errors.name}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group half-width">
              <label>Email Address *</label>
              <input 
                type="email" name="email" 
                value={formData.email} onChange={handleChange}
                className={errors.email ? 'error' : ''}
                placeholder="Enter your email"
                disabled={isSubmitting}
              />
              {errors.email && <span className="error-message">{errors.email}</span>}
            </div>

            <div className="form-group half-width">
              <label>Phone Number *</label>
              <input 
                type="tel" name="phone" 
                value={formData.phone} onChange={handleChange}
                className={errors.phone ? 'error' : ''}
                placeholder="Enter your phone number"
                disabled={isSubmitting}
              />
              {errors.phone && <span className="error-message">{errors.phone}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group half-width">
              <label>Password *</label>
              <div className="password-input-wrapper">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  name="password" 
                  value={formData.password} onChange={handleChange}
                  className={errors.password ? 'error' : ''}
                  placeholder="Create a password"
                  disabled={isSubmitting}
                />
                <button 
                  type="button" 
                  className="btn-toggle-password" 
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isSubmitting}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <span className="error-message">{errors.password}</span>}
            </div>

            <div className="form-group half-width">
              <label>Confirm Password *</label>
              <div className="password-input-wrapper">
                <input 
                  type={showConfirmPassword ? 'text' : 'password'} 
                  name="confirmPassword" 
                  value={formData.confirmPassword} onChange={handleChange}
                  className={errors.confirmPassword ? 'error' : ''}
                  placeholder="Confirm your password"
                  disabled={isSubmitting}
                />
                <button 
                  type="button" 
                  className="btn-toggle-password" 
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isSubmitting}
                >
                  {showConfirmPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
            </div>
          </div>

          <div className="form-group full-width">
            <label>Address *</label>
            <input 
              type="text" name="address" 
              value={formData.address} onChange={handleChange}
              className={errors.address ? 'error' : ''}
              placeholder="Enter your address"
              disabled={isSubmitting}
            />
            {errors.address && <span className="error-message">{errors.address}</span>}
          </div>

          <div className="form-row three-cols">
            <div className="form-group">
              <label>City <span>(Optional)</span></label>
              <input 
                type="text" name="city" 
                value={formData.city} onChange={handleChange}
                placeholder="City"
                disabled={isSubmitting}
              />
            </div>
            <div className="form-group">
              <label>State <span>(Optional)</span></label>
              <input 
                type="text" name="state" 
                value={formData.state} onChange={handleChange}
                placeholder="State"
                disabled={isSubmitting}
              />
            </div>
            <div className="form-group">
              <label>Pincode <span>(Optional)</span></label>
              <input 
                type="text" name="pincode" 
                value={formData.pincode} onChange={handleChange}
                placeholder="Pincode"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="form-group checkbox-group-register">
            <label className="terms-label">
              <input 
                type="checkbox" 
                name="agreeTerms" 
                checked={formData.agreeTerms} 
                onChange={handleChange}
                disabled={isSubmitting}
              />
              <span>I agree to the Terms & Conditions and Privacy Policy.</span>
            </label>
            {errors.agreeTerms && <span className="error-message terms-error">{errors.agreeTerms}</span>}
          </div>

          <button 
            type="submit" 
            className={`btn-auth register-btn ${status === 'success' ? 'success' : ''}`}
            disabled={isSubmitting}
          >
            {status === 'loading' ? 'Creating Account...' : status === 'success' ? 'Account Created' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}