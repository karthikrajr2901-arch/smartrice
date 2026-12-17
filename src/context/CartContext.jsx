import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { CartAPI } from '../services/api';

const CartContext = createContext();

const GUEST_CART_KEY = 'smartrice_guest_cart';

function normalizeItem(item) {
  const pid = String(item.productId ?? item.id);
  return {
    productId: pid,
    id: pid,
    name: item.name,
    variety: item.variety || '',
    price: Number(item.price),
    unit: item.unit || 'kg',
    image: item.image || '',
    quantity: Number(item.quantity) || 1,
  };
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const isAuthenticated = Boolean(user && localStorage.getItem('smartrice_token'));

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 2500);
  }, []);

  // Load cart on mount or when auth state changes
  useEffect(() => {
    let isMounted = true;

    async function loadCart() {
      if (isAuthenticated) {
        setLoading(true);
        const { data, error } = await CartAPI.getCart();
        if (!isMounted) return;
        setLoading(false);

        if (!error && Array.isArray(data?.items)) {
          setCartItems(data.items.map(normalizeItem));
        }
      } else {
        try {
          const raw = localStorage.getItem(GUEST_CART_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          if (isMounted) setCartItems(Array.isArray(parsed) ? parsed.map(normalizeItem) : []);
        } catch {
          if (isMounted) setCartItems([]);
        }
      }
    }

    loadCart();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id, user?.email]);

  const saveGuestCart = (items) => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  };

  const addToCart = async (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const payload = {
      productId: String(product.productId ?? product.id),
      name: product.name,
      variety: product.variety || '',
      price: Number(product.price),
      unit: product.unit || 'kg',
      image: product.image || '',
      quantity: qty,
    };

    if (isAuthenticated) {
      const { data, error } = await CartAPI.addToCart(payload);
      if (error) {
        showToast(error);
        return false;
      }
      if (Array.isArray(data?.items)) {
        setCartItems(data.items.map(normalizeItem));
      }
      showToast(`✓ ${product.name} added to cart!`);
      return true;
    }

    setCartItems((prev) => {
      const idx = prev.findIndex((i) => String(i.productId) === payload.productId);
      let updated;
      if (idx > -1) {
        updated = prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + qty } : item
        );
      } else {
        updated = [...prev, normalizeItem(payload)];
      }
      saveGuestCart(updated);
      return updated;
    });
    showToast(`✓ ${product.name} added to cart!`);
    return true;
  };

  const updateQuantity = async (productId, delta) => {
    const pid = String(productId);
    const existing = cartItems.find((i) => String(i.productId) === pid);
    if (!existing) return;

    const newQuantity = Math.max(1, existing.quantity + delta);
    if (newQuantity === existing.quantity) return;

    if (isAuthenticated) {
      const { data, error } = await CartAPI.updateQuantity(pid, newQuantity);
      if (!error && Array.isArray(data?.items)) {
        setCartItems(data.items.map(normalizeItem));
      }
      return;
    }

    setCartItems((prev) => {
      const updated = prev.map((item) =>
        String(item.productId) === pid ? { ...item, quantity: newQuantity } : item
      );
      saveGuestCart(updated);
      return updated;
    });
  };

  const removeFromCart = async (productId) => {
    const pid = String(productId);

    if (isAuthenticated) {
      const { data, error } = await CartAPI.removeItem(pid);
      if (!error && Array.isArray(data?.items)) {
        setCartItems(data.items.map(normalizeItem));
      }
      return;
    }

    setCartItems((prev) => {
      const updated = prev.filter((item) => String(item.productId) !== pid);
      saveGuestCart(updated);
      return updated;
    });
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      await CartAPI.clearCart();
    } else {
      localStorage.removeItem(GUEST_CART_KEY);
    }
    setCartItems([]);
  };

  const cartCount = cartItems.length;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#2e7d32',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '8px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
            fontWeight: 600,
            zIndex: 10000,
          }}
        >
          {toast}
        </div>
      )}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
