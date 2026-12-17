import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const homeFor = role => (role === 'admin' ? '/admin/dashboard' : role === 'doctor' ? '/doctor/dashboard' : '/patient/dashboard');

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Ask the server who we are. The browser holds no user data of its own - only the HTTP-only cookie.
  useEffect(() => {
    api.get('/auth/me').then(r => setUser(r.user)).catch(() => setUser(null)).finally(() => setLoading(false));
    const expire = () => setUser(null);
    window.addEventListener('hms:unauthorized', expire);
    return () => window.removeEventListener('hms:unauthorized', expire);
  }, []);

  const login = useCallback(async (email, password) => { const r = await api.post('/auth/login', { email, password }); setUser(r.user); return r.user; }, []);
  const register = useCallback(async data => { const r = await api.post('/auth/register', data); setUser(r.user); return r.user; }, []);
  const logout = useCallback(async () => { try { await api.post('/auth/logout'); } finally { setUser(null); } }, []);
  const updateName = useCallback(name => setUser(u => (u ? { ...u, name } : u)), []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateName }}>{children}</AuthContext.Provider>;
}
