import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    if (!api.getToken()) {
      setLoading(false);
      return;
    }
    try {
      const me = await api.get('/auth/me');
      setUser(me);
    } catch {
      api.setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email, password) => {
    const result = await api.post('/auth/login', { email, password });
    if (result.requireRoleSelection) {
      return { requireRoleSelection: true, tempToken: result.tempToken, roles: result.user.roles };
    }
    api.setToken(result.token);
    await loadMe();
    return { requireRoleSelection: false, activeRole: result.user.activeRole };
  };

  const selectRole = async (tempToken, role) => {
    const result = await api.post('/auth/switch-role', { tempToken, role });
    api.setToken(result.token);
    await loadMe();
    return result.user.activeRole;
  };

  const switchActiveRole = async (role) => {
    const result = await api.post('/auth/active-role', { role });
    api.setToken(result.token);
    await loadMe();
    return result.user.activeRole;
  };

  const register = async (payload) => {
    return api.post('/auth/register', payload);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* ignore */
    }
    api.setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, selectRole, switchActiveRole, register, logout, refresh: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
