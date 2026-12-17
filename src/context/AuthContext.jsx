import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check localStorage on mount
    const storedUser = localStorage.getItem('smartrice_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = (userData, token = null) => {
    setUser(userData);
    localStorage.setItem('smartrice_user', JSON.stringify(userData));
    if (token) {
      localStorage.setItem('smartrice_token', token);
    }
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('smartrice_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('smartrice_user');
    localStorage.removeItem('smartrice_token');
  };

  return (
    <AuthContext.Provider value={{ user, login, updateUser, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
