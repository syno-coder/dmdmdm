import { useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';

export function useApi() {
  const { token } = useAuth();
  const h = useCallback((extra: Record<string, string> = {}) => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  }), [token]);

  const req = useCallback(async (url: string, opts: RequestInit = {}) => {
    const r = await fetch(url, { ...opts, headers: { ...h(), ...(opts.headers as any || {}) } });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((d as any).error || 'Request failed');
    return d;
  }, [h]);

  return {
    get: (url: string) => req(url),
    post: (url: string, body: object) => req(url, { method: 'POST', body: JSON.stringify(body) }),
    patch: (url: string, body: object) => req(url, { method: 'PATCH', body: JSON.stringify(body) }),
    del: (url: string) => req(url, { method: 'DELETE' }),
  };
}
