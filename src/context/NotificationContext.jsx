import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { subscribeToRealtimeEvents } from '../services/api';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`notifications_${user.email}`);
      if (saved) {
        setNotifications(JSON.parse(saved));
      } else {
        // Mock initial notifications for new user
        const initial = [
          { id: Date.now() + 1, type: 'system', title: 'Welcome to SmartRice!', message: 'Your account has been created successfully.', read: false, date: 'Just now', icon: '🌾' }
        ];
        setNotifications(initial);
        localStorage.setItem(`notifications_${user.email}`, JSON.stringify(initial));
      }
    } else {
      setNotifications([]);
    }
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const saveToStorage = (updated) => {
    setNotifications(updated);
    if (user) {
      localStorage.setItem(`notifications_${user.email}`, JSON.stringify(updated));
    }
  };

  const markAsRead = (id) => {
    saveToStorage(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = () => {
    saveToStorage(notifications.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id) => {
    saveToStorage(notifications.filter(n => n.id !== id));
  };

  const addNotification = useCallback((notif) => {
    const newNotif = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type: notif.type || 'system',
      title: notif.title,
      message: notif.message,
      read: false,
      date: 'Just now',
      icon: notif.icon || '🔔'
    };
    setNotifications((prev) => {
      const updated = [newNotif, ...prev];
      if (user) {
        localStorage.setItem(`notifications_${user.email}`, JSON.stringify(updated));
      }
      return updated;
    });
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    const unsubscribe = subscribeToRealtimeEvents({
      notification: (payload) => {
        if (payload?.title && payload?.message) {
          addNotification(payload);
        }
      },
    });
    return unsubscribe;
  }, [user, addNotification]);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markAsRead,
      markAllAsRead,
      deleteNotification,
      addNotification
    }}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
