import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';
import { WishlistAPI } from '../services/api';

const WishlistContext = createContext();

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      // Fetch wishlist for this user
      const saved = localStorage.getItem(`wishlist_${user.email}`);
      if (saved) {
        setWishlist(JSON.parse(saved));
      } else {
        setWishlist([]);
      }
    } else {
      setWishlist([]);
    }
    setLoading(false);
  }, [user]);

  const toggleWishlist = (product) => {
    if (!user) return false; // Handled by component to redirect

    const isLiked = wishlist.some(item => item.id === product.id);
    let updated;
    
    if (isLiked) {
      updated = wishlist.filter(item => item.id !== product.id);
      addNotification({
        title: 'Removed from Wishlist',
        message: `${product.name} was removed from your wishlist.`,
        type: 'wishlist'
      });
    } else {
      updated = [...wishlist, product];
      addNotification({
        title: 'Added to Wishlist',
        message: `${product.name} was added to your wishlist.`,
        type: 'wishlist'
      });
    }

    setWishlist(updated);
    localStorage.setItem(`wishlist_${user.email}`, JSON.stringify(updated));
    return true;
  };

  const removeFromWishlist = (id) => {
    if (!user) return;
    const updated = wishlist.filter(item => item.id !== id);
    setWishlist(updated);
    localStorage.setItem(`wishlist_${user.email}`, JSON.stringify(updated));
  };

  const isInWishlist = (id) => {
    return wishlist.some(item => item.id === id);
  };

  return (
    <WishlistContext.Provider value={{
      wishlist,
      wishlistCount: wishlist.length,
      toggleWishlist,
      removeFromWishlist,
      isInWishlist,
      loading
    }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
