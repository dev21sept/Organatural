import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    const stored = localStorage.getItem('customer_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('customer_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setCustomer(res.data.user))
      .catch(() => {
        localStorage.removeItem('customer_token');
        localStorage.removeItem('customer_user');
        setCustomer(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Same form for shoppers and the store admin. Returns 'admin' or 'customer'.
  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.type === 'admin') {
      // The admin panel (/admin) reads these on load.
      localStorage.setItem('admin_token', res.data.token);
      localStorage.setItem('admin_user', JSON.stringify(res.data.admin));
      return 'admin';
    }
    localStorage.setItem('customer_token', res.data.token);
    localStorage.setItem('customer_user', JSON.stringify(res.data.customer));
    setCustomer(res.data.customer);
    return 'customer';
  };

  const register = async (payload) => {
    const res = await api.post('/auth/customer/register', payload);
    localStorage.setItem('customer_token', res.data.token);
    localStorage.setItem('customer_user', JSON.stringify(res.data.customer));
    setCustomer(res.data.customer);
    return res.data.customer;
  };

  const logout = () => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_user');
    setCustomer(null);
  };

  return (
    <AuthContext.Provider value={{ customer, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
