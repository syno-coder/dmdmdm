import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface AuthUser { id: string; email: string; name: string; plan: string; avatar_url?: string; planLimit?: number; plan_expires_at?: string; }

interface Ctx {
  user: AuthUser | null; token: string | null; loading: boolean; error: string | null;
  login(e: string, p: string): Promise<void>;
  register(e: string, n: string, p: string): Promise<void>;
  loginWithGoogle(): void;
  logout(): Promise<void>;
  refreshUser(): Promise<void>;
  clearError(): void;
}

const AuthCtx = createContext<Ctx | null>(null);
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error('useAuth outside provider'); return c; };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('azeel_token'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Handle Google OAuth redirect
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const e = p.get('error');
    if (e) { setError(e === 'google_not_configured' ? 'Google login not configured yet.' : 'Google sign-in failed.'); window.history.replaceState({}, '', window.location.pathname); }
  }, []);

  const fetchMe = async (t: string) => {
    const r = await fetch('/api/auth/me', { headers: { Authorization: `Bearer ${t}` } });
    if (!r.ok) throw new Error('Invalid token');
    return r.json() as Promise<AuthUser>;
  };

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    fetchMe(token).then(u => { setUser(u); setLoading(false); }).catch(() => {
      localStorage.removeItem('azeel_token'); setToken(null); setLoading(false);
    });
  }, [token]);

  const call = async (url: string, body: object) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Request failed');
    return d;
  };

  const setAuth = (data: { token: string; user: AuthUser }) => {
    localStorage.setItem('azeel_token', data.token);
    setToken(data.token); setUser(data.user);
  };

  const login = async (email: string, password: string) => {
    setError(null); setLoading(true);
    try { setAuth(await call('/api/auth/login', { email, password })); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const register = async (email: string, name: string, password: string) => {
    setError(null); setLoading(true);
    try { setAuth(await call('/api/auth/register', { email, name, password })); }
    catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const loginWithGoogle = () => { window.location.href = '/auth/google'; };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('azeel_token'); setToken(null); setUser(null);
  };

  const refreshUser = async () => {
    if (!token) return;
    const u = await fetchMe(token).catch(() => null);
    if (u) setUser(u);
  };

  return (
    <AuthCtx.Provider value={{ user, token, loading, error, login, register, loginWithGoogle, logout, refreshUser, clearError: () => setError(null) }}>
      {children}
    </AuthCtx.Provider>
  );
}
