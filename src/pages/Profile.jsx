import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserAPI } from '../services/api';
import './Profile.css';

const DEFAULT_AI_PREFS = {
  preferredRice: 'Basmati',
  budget: 'Medium (₹65 - ₹110/kg)',
  purpose: 'Daily Meals',
  health: 'Organic Only'
};

const mapUserToFormData = (u) => ({
  name: u?.name || '',
  email: u?.email || '',
  phone: u?.phone || '',
  address: u?.address || '',
  aiPrefs: {
    preferredRice: u?.aiPrefs?.preferredRice || DEFAULT_AI_PREFS.preferredRice,
    budget: u?.aiPrefs?.budget || DEFAULT_AI_PREFS.budget,
    purpose: u?.aiPrefs?.purpose || DEFAULT_AI_PREFS.purpose,
    health: u?.aiPrefs?.health || DEFAULT_AI_PREFS.health,
  }
});

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(() => mapUserToFormData(user));
  const [savedData, setSavedData] = useState(() => mapUserToFormData(user));
  const [stats, setStats] = useState({
    totalOrders: 0,
    riceBoughtKg: 0,
    varietiesTried: 0,
    favorites: []
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      const { data, error, status } = await UserAPI.getProfile();
      if (!isMounted) return;

      if (status === 401) {
        logout();
        navigate('/login');
        return;
      }

      if (error) {
        setErrorMsg(error);
        return;
      }

      if (data?.user) {
        const mapped = mapUserToFormData(data.user);
        setFormData(mapped);
        setSavedData(mapped);
        updateUser(data.user);
      }

      if (data?.stats) {
        setStats(data.stats);
      }
    }

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg('');

    const { data, error, status } = await UserAPI.updateProfile({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      aiPrefs: formData.aiPrefs
    });

    setIsSaving(false);

    if (status === 401) {
      logout();
      navigate('/login');
      return;
    }

    if (error || !data?.user) {
      const msg = error || 'Failed to update profile.';
      setErrorMsg(msg);
      alert(msg);
      return;
    }

    const mapped = mapUserToFormData(data.user);
    setFormData(mapped);
    setSavedData(mapped);
    updateUser(data.user);
    setIsEditing(false);
    alert('Profile updated successfully!');
  };

  const handleCancel = () => {
    setFormData(savedData);
    setErrorMsg('');
    setIsEditing(false);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAiPrefChange = (e) => {
    setFormData({
      ...formData,
      aiPrefs: { ...formData.aiPrefs, [e.target.name]: e.target.value }
    });
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h1>Welcome, {formData.name || 'User'}</h1>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>

      {errorMsg && <div className="api-error-banner">{errorMsg}</div>}

      <div className="profile-layout">
        {/* Left Column: Stats & Favorites */}
        <div className="profile-left-col">
          {/* Order Statistics */}
          <div className="profile-card stats-card">
            <h2>Order Statistics</h2>
            <div className="stats-grid">
              <div className="stat-box">
                <span className="stat-value">{stats.totalOrders}</span>
                <span className="stat-label">Total Orders</span>
              </div>
              <div className="stat-box">
                <span className="stat-value">{stats.riceBoughtKg} kg</span>
                <span className="stat-label">Rice Bought</span>
              </div>
              <div className="stat-box">
                <span className="stat-value">{stats.varietiesTried}</span>
                <span className="stat-label">Varieties Tried</span>
              </div>
            </div>
            <button className="btn-outline mt-1" onClick={() => navigate('/orders')}>View Order History</button>
          </div>

          {/* Favorite Rice */}
          <div className="profile-card fav-card">
            <h2>Your Favorite Rice</h2>
            {stats.favorites && stats.favorites.length > 0 ? (
              stats.favorites.map((fav, idx) => (
                <div className="fav-item" key={fav.name}>
                  <div className="fav-icon">{idx === 0 ? '🍚' : '🌾'}</div>
                  <div className="fav-info">
                    <h3>{fav.name}</h3>
                    <p>Ordered {fav.count} {fav.count === 1 ? 'time' : 'times'}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="fav-item">
                <div className="fav-icon">🍚</div>
                <div className="fav-info">
                  <h3>No orders yet</h3>
                  <p>Your most ordered rice varieties will appear here.</p>
                </div>
              </div>
            )}
            <button className="btn-outline mt-1" onClick={() => navigate('/wishlist')}>View Wishlist</button>
          </div>
        </div>

        {/* Right Column: Settings & AI Prefs */}
        <div className="profile-right-col">
          <form onSubmit={handleSave} className="profile-form">
            <div className="profile-card">
              <div className="card-header-flex">
                <h2>Profile Information</h2>
                {!isEditing && (
                  <button type="button" className="btn-edit-text" onClick={() => setIsEditing(true)}>
                    ✏️ Edit
                  </button>
                )}
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label>Full Name</label>
                  <input 
                    type="text" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    disabled={!isEditing} 
                  />
                </div>
                <div className="form-group">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    name="email" 
                    value={formData.email} 
                    onChange={handleChange} 
                    disabled={!isEditing} 
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input 
                    type="tel" 
                    name="phone" 
                    value={formData.phone} 
                    onChange={handleChange} 
                    disabled={!isEditing} 
                  />
                </div>
                <div className="form-group full-width">
                  <label>Saved Address</label>
                  <textarea 
                    name="address" 
                    rows="2"
                    value={formData.address} 
                    onChange={handleChange} 
                    disabled={!isEditing}
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="profile-card ai-prefs-card">
              <h2>🧠 AI Recommendation Preferences</h2>
              <p className="ai-desc">These settings help our AI suggest the best rice varieties for you.</p>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>Preferred Rice Type</label>
                  <select 
                    name="preferredRice" 
                    value={formData.aiPrefs.preferredRice} 
                    onChange={handleAiPrefChange}
                    disabled={!isEditing}
                  >
                    <option value="Basmati">Basmati</option>
                    <option value="Sona Masuri">Sona Masuri</option>
                    <option value="Brown Rice">Brown Rice</option>
                    <option value="Ponni">Ponni</option>
                    <option value="No Preference">No Preference</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Typical Budget</label>
                  <select 
                    name="budget" 
                    value={formData.aiPrefs.budget} 
                    onChange={handleAiPrefChange}
                    disabled={!isEditing}
                  >
                    <option value="Economy (Under ₹65/kg)">Economy (Under ₹65/kg)</option>
                    <option value="Medium (₹65 - ₹110/kg)">Medium (₹65 - ₹110/kg)</option>
                    <option value="Premium (₹110+/kg)">Premium (₹110+/kg)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Primary Cooking Purpose</label>
                  <select 
                    name="purpose" 
                    value={formData.aiPrefs.purpose} 
                    onChange={handleAiPrefChange}
                    disabled={!isEditing}
                  >
                    <option value="Daily Meals">Daily Meals</option>
                    <option value="Biryani & Special">Biryani & Special Dishes</option>
                    <option value="Batter (Idli/Dosa)">Batter (Idli/Dosa)</option>
                    <option value="Health/Diet">Health/Diet</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Health Preference</label>
                  <select 
                    name="health" 
                    value={formData.aiPrefs.health} 
                    onChange={handleAiPrefChange}
                    disabled={!isEditing}
                  >
                    <option value="Organic Only">Organic Only</option>
                    <option value="Low GI">Low GI (Diabetic Friendly)</option>
                    <option value="High Fiber">High Fiber</option>
                    <option value="None">None</option>
                  </select>
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={handleCancel} disabled={isSaving}>Cancel</button>
                <button type="submit" className="btn-save" disabled={isSaving}>
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}