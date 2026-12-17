import { mockProducts } from '../data/mockProducts';
import { getDemoMarketPrices, DEMO_VARIETIES } from '../data/demoMarketPrices';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/**
 * Helper to handle fetch requests with a unified response format and error handling.
 */
async function fetchWithFallback(endpoint, options = {}, fallbackData = null) {
  try {
    const token = localStorage.getItem('smartrice_token');
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      }
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const err = new Error(errorBody.message || `API Error: ${response.status}`);
      err.status = response.status;
      throw err;
    }

    const data = await response.json();
    return { data, error: null, status: response.status };
  } catch (error) {
    if (fallbackData !== null) {
      return { data: fallbackData, error: null, isMock: true };
    }
    return { data: null, error: error.message, status: error.status || null };
  }
}

// -------------------------
// Authentication
// -------------------------
export const AuthAPI = {
  login: (credentials) => fetchWithFallback('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),
  
  register: (userData) => fetchWithFallback('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  }),
};

// -------------------------
// Products
// -------------------------
export const ProductAPI = {
  getAll: () => fetchWithFallback('/products', {}, mockProducts),
  
  getById: (id) => {
    const fallback = mockProducts.find(p => String(p.id) === String(id));
    return fetchWithFallback(`/products/${id}`, {}, fallback);
  },

  create: (productData) => fetchWithFallback('/products', {
    method: 'POST',
    body: JSON.stringify(productData)
  }),

  update: (id, productData) => fetchWithFallback(`/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData)
  }),

  delete: (id) => fetchWithFallback(`/products/${id}`, {
    method: 'DELETE'
  }),
  
  getCategories: () => fetchWithFallback('/categories', {}, [
    'Basmati', 'Ponni', 'Brown Rice', 'Sona Masuri', 'Organic Rice', 'Idli Rice', 'Seeraga Samba'
  ])
};

// -------------------------
// AI Recommendations & Scanner
// -------------------------
export const AiAPI = {
  getRecommendations: (preferences) => fetchWithFallback('/ai/recommend', {
    method: 'POST',
    body: JSON.stringify(preferences)
  }, { recommendations: [mockProducts[0], mockProducts[1], mockProducts[3]], source: 'fallback' }),
  scanRice: (payload) => fetchWithFallback('/ai/scan', {
    method: 'POST',
    body: JSON.stringify(payload)
  }),
};

// -------------------------
// Cart & Wishlist
// -------------------------
export const CartAPI = {
  getCart: () => fetchWithFallback('/cart', {}),
  addToCart: (item) => fetchWithFallback('/cart', { method: 'POST', body: JSON.stringify(item) }),
  updateQuantity: (productId, quantity) => fetchWithFallback(`/cart/${productId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity })
  }),
  removeItem: (productId) => fetchWithFallback(`/cart/${productId}`, { method: 'DELETE' }),
  clearCart: () => fetchWithFallback('/cart', { method: 'DELETE' }),
};

export const WishlistAPI = {
  getWishlist: () => fetchWithFallback('/wishlist', {}, []),
  addToWishlist: (item) => fetchWithFallback('/wishlist', { method: 'POST', body: JSON.stringify(item) }, { success: true }),
};

// -------------------------
// Orders & Reviews
// -------------------------
export const OrderAPI = {
  getOrders: () => fetchWithFallback('/orders', {}),
  getAllAdminOrders: () => fetchWithFallback('/orders/admin/all', {}),
  updateStatus: (orderId, status) => fetchWithFallback(`/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  }),
  createOrder: (orderData) => fetchWithFallback('/orders', { method: 'POST', body: JSON.stringify(orderData) }),
};

export const PaymentAPI = {
  createOrder: (payload) => fetchWithFallback('/payment/create-order', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  verifyPayment: (payload) => fetchWithFallback('/payment/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
};

export const ReviewAPI = {
  getProductReviews: (productId) => fetchWithFallback(`/reviews/${productId}`, {}, []),
  addReview: (review) => fetchWithFallback('/reviews', { method: 'POST', body: JSON.stringify(review) }, { success: true }),
};

// -------------------------
// Users & Notifications
// -------------------------
export const UserAPI = {
  getProfile: () => fetchWithFallback('/users/profile', {}),
  updateProfile: (data) => fetchWithFallback('/users/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

export const NotificationAPI = {
  getNotifications: () => fetchWithFallback('/notifications', {}, []),
};

// -------------------------
// Admin
// -------------------------
export const AdminAPI = {
  getDashboardStats: () => fetchWithFallback('/admin/stats', {}, {
    totalProducts: 48,
    totalOrders: 1284,
    totalUsers: 5920,
    revenue: 45230
  }),
};


export const getHealth = async () => {
  const response = await fetch(`${API_URL}/health`);

  if (!response.ok) {
    throw new Error(`Backend request failed: ${response.status}`);
  }

  return response.json();
};

// -------------------------
// Tamil Nadu Real-Time Rice Market Prices
// -------------------------
export const MarketPriceAPI = {
  getPrices: ({ district = 'Chennai', variety = 'All' } = {}) => {
    const params = new URLSearchParams({ district, variety });
    return fetchWithFallback(`/market-prices?${params.toString()}`, {}, getDemoMarketPrices({ district, variety }));
  },
  syncPrices: () => fetchWithFallback('/market-prices/sync', { method: 'POST' }, {
    synced: true,
    isDemo: true,
    insertedOrUpdated: DEMO_VARIETIES.length,
    message: 'Demo Data – Not Live Government Prices (showing sample Tamil Nadu market prices).',
  }),
};

// -------------------------
// Real-time Server-Sent Events (SSE)
// -------------------------
export function subscribeToRealtimeEvents(handlers = {}) {
  if (typeof EventSource === 'undefined') return () => {};
  const token = localStorage.getItem('smartrice_token');
  const url = token ? `${API_URL}/events?token=${encodeURIComponent(token)}` : `${API_URL}/events`;
  const source = new EventSource(url);

  Object.entries(handlers).forEach(([eventName, handler]) => {
    if (typeof handler === 'function') {
      source.addEventListener(eventName, (event) => {
        try {
          const parsed = JSON.parse(event.data);
          handler(parsed);
        } catch {
          // Ignore malformed SSE payload
        }
      });
    }
  });

  return () => {
    source.close();
  };
}
