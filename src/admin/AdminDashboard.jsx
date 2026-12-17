import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ProductAPI, OrderAPI, subscribeToRealtimeEvents } from '../services/api';
import './AdminDashboard.css';
import { formatPrice } from '../utils/currency';

const SIDEBAR_LINKS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'products', label: 'Products', icon: '🌾' },
  { id: 'inventory', label: 'Inventory', icon: '📦' },
  { id: 'orders', label: 'Orders', icon: '🛒' },
  { id: 'customers', label: 'Customers', icon: '👥' },
  { id: 'reviews', label: 'Reviews', icon: '⭐' },
  { id: 'ai', label: 'AI Management', icon: '🧠' },
  { id: 'notifications', label: 'Notifications', icon: '🔔' },
  { id: 'reports', label: 'Reports', icon: '📈' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Product & Order Management State
  const [products, setProducts] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productError, setProductError] = useState('');
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    async function loadDashboardData() {
      const [{ data: prodData, error: prodErr }, { data: ordData }] = await Promise.all([
        ProductAPI.getAll(),
        OrderAPI.getAllAdminOrders(),
      ]);
      if (isMounted && !prodErr && Array.isArray(prodData)) {
        setProducts(prodData);
      }
      if (isMounted && Array.isArray(ordData?.orders)) {
        setAdminOrders(ordData.orders);
      }
    }
    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    return subscribeToRealtimeEvents({
      stock_updated: (payload) => {
        if (!Array.isArray(payload?.updates)) return;
        setProducts((prev) =>
          prev.map((p) => {
            const match = payload.updates.find((u) => String(u.id) === String(p.id));
            return match ? { ...p, stock: match.stock ?? p.stock, price: match.price ?? p.price } : p;
          })
        );
      },
      order_created: (payload) => {
        if (payload?.order) {
          setAdminOrders((prev) => [payload.order, ...prev.filter((o) => o.orderId !== payload.order.orderId)]);
        }
      },
      order_status_updated: (payload) => {
        if (payload?.orderId && payload?.status) {
          setAdminOrders((prev) =>
            prev.map((o) => (o.orderId === payload.orderId ? { ...o, status: payload.status } : o))
          );
        }
      },
    });
  }, []);

  const handleOrderStatusChange = async (orderId, status) => {
    const { data, error } = await OrderAPI.updateStatus(orderId, status);
    if (error) {
      alert(error);
      return;
    }
    if (data?.order) {
      setAdminOrders((prev) => prev.map((o) => (o.orderId === orderId ? data.order : o)));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setProductError('');

    const formData = new FormData(e.target);
    const name = String(formData.get('name') || '').trim();
    const variety = String(formData.get('variety') || '').trim();
    const category = String(formData.get('category') || '').trim();
    const priceRaw = formData.get('price');
    const stockRaw = formData.get('stock');
    const image = String(formData.get('image') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const ratingRaw = formData.get('rating');
    const smartScoreRaw = formData.get('smartScore');

    if (!name) return setProductError('Rice Name is required.');
    if (!variety) return setProductError('Rice Variety is required.');
    if (!category) return setProductError('Category is required.');
    if (priceRaw === '' || Number(priceRaw) <= 0 || Number.isNaN(Number(priceRaw))) {
      return setProductError('Price per kg must be greater than 0.');
    }
    if (stockRaw === '' || Number(stockRaw) < 0 || Number.isNaN(Number(stockRaw))) {
      return setProductError('Available Stock (kg) must be 0 or greater.');
    }
    if (!image) return setProductError('Rice Image URL is required.');
    if (!description) return setProductError('Description is required.');

    const payload = {
      name,
      variety,
      category,
      price: parseFloat(priceRaw),
      stock: parseInt(stockRaw, 10),
      rating: ratingRaw !== '' ? parseFloat(ratingRaw) : 4.5,
      smartScore: smartScoreRaw !== '' ? parseInt(smartScoreRaw, 10) : 90,
      image,
      description,
    };

    setIsSavingProduct(true);
    const { data, error } = editingProduct
      ? await ProductAPI.update(editingProduct.id, payload)
      : await ProductAPI.create(payload);
    setIsSavingProduct(false);

    if (error || !data?.product) {
      setProductError(error || 'Failed to save product. Make sure you are logged in as Admin.');
      return;
    }

    if (editingProduct) {
      setProducts(products.map(p => (p.id === data.product.id ? data.product : p)));
    } else {
      setProducts([data.product, ...products]);
    }
    setIsProductModalOpen(false);
    setEditingProduct(null);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;

    const { error } = await ProductAPI.delete(id);
    if (error) {
      alert(error);
      return;
    }
    setProducts(products.filter(p => p.id !== id));
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setProductError('');
    setIsProductModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setProductError('');
    setIsProductModalOpen(true);
  };

  return (
    <div className="admin-container">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div className="admin-overlay" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`admin-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>Admin Panel</h2>
        </div>
        <nav className="sidebar-nav">
          {SIDEBAR_LINKS.map(link => (
            <button
              key={link.id}
              className={`sidebar-link ${activeTab === link.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(link.id);
                setIsSidebarOpen(false);
              }}
            >
              <span className="link-icon">{link.icon}</span>
              {link.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="btn-admin-logout" onClick={handleLogout}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button className="btn-mobile-menu" onClick={() => setIsSidebarOpen(true)}>
              ☰
            </button>
            <h1>{SIDEBAR_LINKS.find(l => l.id === activeTab)?.label}</h1>
          </div>
          <div className="topbar-right">
            <span className="admin-user-name">Welcome, {user?.name || 'Admin'}</span>
            <div className="admin-avatar">A</div>
          </div>
        </header>

        <div className="admin-content-area">
          {activeTab === 'dashboard' ? (
            <>
              {/* Stat Cards */}
              <div className="stat-cards-grid">
                <div className="stat-card">
                  <div className="stat-icon bg-blue">🌾</div>
                  <div className="stat-info">
                    <h3>Total Products</h3>
                    <p>{products.length}</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon bg-green">🛒</div>
                  <div className="stat-info">
                    <h3>Total Orders</h3>
                    <p>{adminOrders.length}</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon bg-orange">📦</div>
                  <div className="stat-info">
                    <h3>Total Stock</h3>
                    <p>{products.reduce((acc, p) => acc + Number(p.stock || 0), 0)} kg</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon bg-purple">💰</div>
                  <div className="stat-info">
                    <h3>Revenue</h3>
                    <p>{formatPrice(adminOrders.reduce((acc, o) => acc + Number(o.total || 0), 0))}</p>
                  </div>
                </div>
              </div>

              {/* Charts Area */}
              <div className="charts-grid">
                
                {/* Sales Chart (Mock CSS Bar Chart) */}
                <div className="chart-card">
                  <h3>Monthly Sales (₹)</h3>
                  <div className="mock-bar-chart">
                    <div className="bar-group"><div className="bar" style={{height: '40%'}}></div><span>Jan</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '65%'}}></div><span>Feb</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '50%'}}></div><span>Mar</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '80%'}}></div><span>Apr</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '95%'}}></div><span>May</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '70%'}}></div><span>Jun</span></div>
                  </div>
                </div>

                {/* Orders Chart (Mock CSS Line/Bar) */}
                <div className="chart-card">
                  <h3>Recent Orders</h3>
                  <div className="mock-bar-chart secondary">
                    <div className="bar-group"><div className="bar" style={{height: '30%'}}></div><span>Mon</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '50%'}}></div><span>Tue</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '45%'}}></div><span>Wed</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '70%'}}></div><span>Thu</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '90%'}}></div><span>Fri</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '100%'}}></div><span>Sat</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '85%'}}></div><span>Sun</span></div>
                  </div>
                </div>

                {/* Popular Rice (Mock Progress Bars) */}
                <div className="chart-card full-width">
                  <h3>Most Popular Rice Varieties</h3>
                  <div className="popular-list">
                    <div className="popular-item">
                      <div className="pop-info">
                        <span>Premium Basmati</span>
                        <span>45%</span>
                      </div>
                      <div className="pop-track"><div className="pop-fill" style={{width: '45%'}}></div></div>
                    </div>
                    <div className="popular-item">
                      <div className="pop-info">
                        <span>Sona Masuri (Organic)</span>
                        <span>30%</span>
                      </div>
                      <div className="pop-track"><div className="pop-fill" style={{width: '30%'}}></div></div>
                    </div>
                    <div className="popular-item">
                      <div className="pop-info">
                        <span>Seeraga Samba</span>
                        <span>15%</span>
                      </div>
                      <div className="pop-track"><div className="pop-fill" style={{width: '15%'}}></div></div>
                    </div>
                    <div className="popular-item">
                      <div className="pop-info">
                        <span>Brown Rice</span>
                        <span>10%</span>
                      </div>
                      <div className="pop-track"><div className="pop-fill" style={{width: '10%'}}></div></div>
                    </div>
                  </div>
                </div>

              </div>
            </>
          ) : activeTab === 'products' ? (
            <div className="admin-products-section">
              <div className="section-header-flex">
                <h2>Manage Products</h2>
                <button className="btn-primary" onClick={openAddModal}>+ Add Product</button>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Name / Variety</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Score</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(product => (
                      <tr key={product.id}>
                        <td><img src={product.image} alt={product.name} className="table-img" /></td>
                        <td>
                          <strong>{product.name}</strong><br/>
                          <span className="text-muted">{product.variety}</span>
                        </td>
                        <td>{product.category}</td>
                        <td>{formatPrice(product.price)}</td>
                        <td>{product.smartScore}</td>
                        <td>
                          <div className="table-actions">
                            <button className="btn-icon edit" onClick={() => openEditModal(product)}>✏️</button>
                            <button className="btn-icon delete" onClick={() => handleDeleteProduct(product.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'inventory' ? (
            <div className="admin-inventory-section">
              <div className="section-header-flex">
                <h2>Inventory Management</h2>
              </div>
              
              <div className="inventory-summary">
                <div className="inv-card">
                  <h4>Current Stock</h4>
                  <p>{products.reduce((acc, p) => acc + p.stock, 0)} kg</p>
                </div>
                <div className="inv-card warning">
                  <h4>Low Stock</h4>
                  <p>{products.filter(p => p.stock > 0 && p.stock <= 50).length} Items</p>
                </div>
                <div className="inv-card danger">
                  <h4>Out of Stock</h4>
                  <p>{products.filter(p => p.stock === 0).length} Items</p>
                </div>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Stock Level (kg)</th>
                      <th>Status</th>
                      <th>Quick Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(product => {
                      let status = 'In Stock';
                      let statusClass = 'status-good';
                      if (product.stock === 0) {
                        status = 'Out of Stock';
                        statusClass = 'status-danger';
                      } else if (product.stock <= 50) {
                        status = 'Low Stock';
                        statusClass = 'status-warning';
                      }
                      return (
                        <tr key={product.id}>
                          <td><strong>{product.name}</strong></td>
                          <td>{product.stock}</td>
                          <td><span className={`inv-status-badge ${statusClass}`}>{status}</span></td>
                          <td>
                            <button className="btn-outline-small" onClick={() => openEditModal(product)}>Update Stock</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'ai' ? (
            <div className="admin-ai-section">
              <div className="section-header-flex">
                <h2>🧠 AI Recommendation Management</h2>
                <button className="btn-primary">Deploy AI Models</button>
              </div>

              {/* Top: AI Recommendation Statistics */}
              <div className="ai-stats-grid">
                <div className="ai-stat-card">
                  <h4>Total Recommendations Generated</h4>
                  <p>12,450</p>
                  <span className="trend positive">↑ 15% this week</span>
                </div>
                <div className="ai-stat-card">
                  <h4>Recommendation Click-through Rate</h4>
                  <p>68.4%</p>
                  <span className="trend positive">↑ 2.1% this week</span>
                </div>
                <div className="ai-stat-card">
                  <h4>Conversion from AI</h4>
                  <p>34.2%</p>
                  <span className="trend positive">↑ 5.4% this week</span>
                </div>
              </div>

              {/* Middle: AI Insights */}
              <div className="ai-insights-layout">
                <div className="ai-insight-box">
                  <h3>Most Recommended Rice</h3>
                  <ul className="ai-list">
                    <li><span>1. Premium Basmati</span> <span className="score">3,200 times</span></li>
                    <li><span>2. Organic Sona Masuri</span> <span className="score">2,850 times</span></li>
                    <li><span>3. Brown Rice</span> <span className="score">1,940 times</span></li>
                  </ul>
                </div>
                <div className="ai-insight-box">
                  <h3>Most Searched Queries</h3>
                  <ul className="ai-list">
                    <li><span>1. "best rice for biryani"</span> <span className="score">1,500 times</span></li>
                    <li><span>2. "diabetic friendly rice"</span> <span className="score">1,200 times</span></li>
                    <li><span>3. "daily cooking rice"</span> <span className="score">950 times</span></li>
                  </ul>
                </div>
                <div className="ai-insight-box">
                  <h3>Popular AI Recipes</h3>
                  <ul className="ai-list">
                    <li><span>1. Hyderabadi Biryani</span> <span className="score">Match: Basmati</span></li>
                    <li><span>2. Soft Idli / Dosa</span> <span className="score">Match: Idli Rice</span></li>
                    <li><span>3. Lemon Rice</span> <span className="score">Match: Ponni</span></li>
                  </ul>
                </div>
              </div>

              {/* Bottom: Management Panels */}
              <div className="ai-management-panels">
                
                <div className="ai-panel">
                  <div className="panel-header">
                    <h3>⚙️ Smart Rice Score Factors</h3>
                    <button className="btn-outline-small">Edit Weights</button>
                  </div>
                  <div className="factor-sliders">
                    <div className="factor">
                      <label>Quality (30%)</label>
                      <input type="range" min="0" max="100" defaultValue="30" />
                    </div>
                    <div className="factor">
                      <label>Taste (25%)</label>
                      <input type="range" min="0" max="100" defaultValue="25" />
                    </div>
                    <div className="factor">
                      <label>Health (20%)</label>
                      <input type="range" min="0" max="100" defaultValue="20" />
                    </div>
                    <div className="factor">
                      <label>Value (15%)</label>
                      <input type="range" min="0" max="100" defaultValue="15" />
                    </div>
                    <div className="factor">
                      <label>Popularity (10%)</label>
                      <input type="range" min="0" max="100" defaultValue="10" />
                    </div>
                  </div>
                </div>

                <div className="ai-panel">
                  <div className="panel-header">
                    <h3>🤖 AI Prompts & Rules</h3>
                    <button className="btn-outline-small">Add Rule</button>
                  </div>
                  <div className="rule-list">
                    <div className="rule-item">
                      <strong>System Prompt: Recommendation Engine</strong>
                      <p>"You are an expert rice sommelier. Given user preferences, suggest the top 3 rice varieties..."</p>
                      <button className="btn-text">Edit Prompt</button>
                    </div>
                    <div className="rule-item">
                      <strong>Rule: Health Priority overrides Budget</strong>
                      <p>If user selects "Low GI" or "Diabetic Friendly", deprioritize economy rice even if budget is low.</p>
                      <button className="btn-text">Edit Rule</button>
                    </div>
                    <div className="rule-item">
                      <strong>Category Mapping</strong>
                      <p>Mapping 12 UI categories to 5 model constraint categories.</p>
                      <button className="btn-text">Edit Mapping</button>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          ) : activeTab === 'reports' ? (
            <div className="admin-reports-section">
              <div className="section-header-flex">
                <h2>📈 Comprehensive Reports</h2>
                <div className="reports-time-filter">
                  <button className="btn-filter">Daily</button>
                  <button className="btn-filter">Weekly</button>
                  <button className="btn-filter active">Monthly</button>
                  <button className="btn-filter">Yearly</button>
                </div>
              </div>

              {/* Sales & Customer Summary */}
              <div className="reports-summary-grid">
                <div className="r-card">
                  <h5>Gross Sales</h5>
                  <p>{formatPrice(adminOrders.reduce((acc, o) => acc + Number(o.total || 0), 0))}</p>
                  <span>Live total from placed orders</span>
                </div>
                <div className="r-card">
                  <h5>Orders</h5>
                  <p>{adminOrders.length}</p>
                  <span>Live order count</span>
                </div>
                <div className="r-card">
                  <h5>New Users</h5>
                  <p>342</p>
                  <span>+15.3% vs last period</span>
                </div>
                <div className="r-card">
                  <h5>Returning Users</h5>
                  <p>65%</p>
                  <span>Avg 2.4 orders/customer</span>
                </div>
              </div>

              {/* Charts Row */}
              <div className="reports-charts-row">
                <div className="r-chart-box">
                  <h3>Sales Trend</h3>
                  <div className="mock-bar-chart">
                    <div className="bar-group"><div className="bar" style={{height: '30%'}}></div><span>W1</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '45%'}}></div><span>W2</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '65%'}}></div><span>W3</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '90%'}}></div><span>W4</span></div>
                  </div>
                </div>
                
                <div className="r-chart-box">
                  <h3>Customer Acquisition</h3>
                  <div className="mock-bar-chart secondary">
                    <div className="bar-group"><div className="bar" style={{height: '50%'}}></div><span>Org</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '80%'}}></div><span>Ads</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '30%'}}></div><span>Soc</span></div>
                    <div className="bar-group"><div className="bar" style={{height: '60%'}}></div><span>Ref</span></div>
                  </div>
                </div>
              </div>

              {/* Product Performance */}
              <div className="product-performance-grid">
                
                <div className="perf-box">
                  <div className="perf-header green">🏆 Top Selling Rice</div>
                  <ul className="perf-list">
                    <li><span>1. Premium Basmati</span> <strong>840 kg</strong></li>
                    <li><span>2. Organic Sona Masuri</span> <strong>620 kg</strong></li>
                    <li><span>3. Idli Rice</span> <strong>450 kg</strong></li>
                  </ul>
                </div>

                <div className="perf-box">
                  <div className="perf-header red">⚠️ Low Selling Rice</div>
                  <ul className="perf-list">
                    <li><span>1. Bamboo Rice</span> <strong>12 kg</strong></li>
                    <li><span>2. Red Kavuni Rice</span> <strong>18 kg</strong></li>
                    <li><span>3. Jasmine Rice</span> <strong>25 kg</strong></li>
                  </ul>
                </div>

                <div className="perf-box">
                  <div className="perf-header blue">👁️ Most Viewed</div>
                  <ul className="perf-list">
                    <li><span>1. Premium Basmati</span> <strong>12k views</strong></li>
                    <li><span>2. Seeraga Samba</span> <strong>8.5k views</strong></li>
                    <li><span>3. Brown Rice</span> <strong>7.2k views</strong></li>
                  </ul>
                </div>

                <div className="perf-box">
                  <div className="perf-header purple">❤️ Most Wishlisted</div>
                  <ul className="perf-list">
                    <li><span>1. Seeraga Samba</span> <strong>850 lists</strong></li>
                    <li><span>2. Organic Ponni</span> <strong>620 lists</strong></li>
                    <li><span>3. Black Rice</span> <strong>410 lists</strong></li>
                  </ul>
                </div>

              </div>

            </div>
          ) : activeTab === 'orders' ? (
            <div className="admin-products-section">
              <div className="section-header-flex">
                <h2>Live Customer Orders ({adminOrders.length})</h2>
              </div>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Live Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminOrders.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '1.5rem' }}>
                          No customer orders yet. Orders placed at checkout appear here in real time.
                        </td>
                      </tr>
                    ) : (
                      adminOrders.map((order) => (
                        <tr key={order.orderId}>
                          <td><strong>#{order.orderId}</strong></td>
                          <td>{order.shippingAddress?.fullName || 'Customer'}</td>
                          <td>{(order.items || []).map((i) => `${i.name} (${i.quantity}kg)`).join(', ')}</td>
                          <td>{formatPrice(order.total)}</td>
                          <td>{String(order.paymentMethod || 'COD').toUpperCase()}</td>
                          <td>
                            <select
                              value={order.status || 'Placed'}
                              onChange={(e) => handleOrderStatusChange(order.orderId, e.target.value)}
                              className="stock-input"
                              style={{ width: 'auto', padding: '0.35rem 0.5rem' }}
                            >
                              {['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="coming-soon-tab">
              <span className="tab-icon">{SIDEBAR_LINKS.find(l => l.id === activeTab)?.icon}</span>
              <h2>{SIDEBAR_LINKS.find(l => l.id === activeTab)?.label} Module</h2>
              <p>This section is currently under development.</p>
            </div>
          )}
        </div>
      </main>

      {/* Product Modal */}
      {isProductModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingProduct ? 'Edit Rice Product' : 'Add New Rice Product'}</h2>
              <button type="button" className="btn-close" onClick={() => setIsProductModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveProduct} className="modal-form">
              {productError && (
                <div className="api-error-banner" style={{ marginBottom: '1rem' }}>
                  {productError}
                </div>
              )}
              <div className="form-grid">
                <div className="form-group">
                  <label>Rice Name *</label>
                  <input type="text" name="name" placeholder="e.g. Traditional Red Kavuni" defaultValue={editingProduct?.name} required />
                </div>
                <div className="form-group">
                  <label>Rice Variety *</label>
                  <input type="text" name="variety" placeholder="e.g. Red Kavuni" defaultValue={editingProduct?.variety} required />
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <input type="text" name="category" placeholder="e.g. Organic Rice, Basmati" defaultValue={editingProduct?.category || ''} required />
                </div>
                <div className="form-group">
                  <label>Price per kg *</label>
                  <input type="number" step="0.01" min="0.01" name="price" placeholder="e.g. 120.00" defaultValue={editingProduct?.price} required />
                </div>
                <div className="form-group">
                  <label>Available Stock (kg) *</label>
                  <input type="number" min="0" name="stock" defaultValue={editingProduct?.stock ?? 0} required />
                </div>
                <div className="form-group">
                  <label>Smart Score</label>
                  <input type="number" min="0" max="100" name="smartScore" defaultValue={editingProduct?.smartScore || 90} required />
                </div>
                <div className="form-group">
                  <label>Rating</label>
                  <input type="number" step="0.1" min="0" max="5" name="rating" defaultValue={editingProduct?.rating || 4.5} required />
                </div>
                <div className="form-group">
                  <label>Rice Image *</label>
                  <input type="text" name="image" placeholder="/images/basmati.jpg or https://..." defaultValue={editingProduct?.image || ''} required />
                </div>
                <div className="form-group full-width">
                  <label>Description *</label>
                  <textarea name="description" rows="3" placeholder="Describe grain quality, aroma, and best dishes..." defaultValue={editingProduct?.description} required></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-outline-modal" onClick={() => setIsProductModalOpen(false)} disabled={isSavingProduct}>Cancel</button>
                <button type="submit" className="btn-primary-modal" disabled={isSavingProduct}>
                  {isSavingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}