import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Btn, Spinner } from '../components/ui';

const PINK = '#E1306C', PURPLE = '#833AB4';

export default function AuthModal({ initialMode, onClose }: { initialMode: 'login' | 'register'; onClose(): void }) {
  const { login, register, loginWithGoogle, error, loading, clearError } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [localErr, setLocalErr] = useState('');

  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => { clearError(); setLocalErr(''); }, [mode]);

  const inp: React.CSSProperties = { width: '100%', padding: '11px 14px', borderRadius: 9, border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#fff', fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.2s' };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); clearError(); setLocalErr('');
    if (mode === 'register') {
      if (password.length < 8) { setLocalErr('Password must be at least 8 characters'); return; }
      await register(email, name, password);
    } else {
      await login(email, password);
    }
  };

  const err = localErr || error;

  return (
    <>
      <style>{`
        @keyframes mIn{from{opacity:0;transform:scale(0.95) translateY(16px)}to{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .ainp:focus{border-color:rgba(225,48,108,0.55)!important;background:rgba(255,255,255,0.07)!important}
        .ainp::placeholder{color:rgba(255,255,255,0.22)}
      `}</style>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'Inter, -apple-system, sans-serif' }}>
        <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 420, background: 'linear-gradient(145deg, #13111e, #0f0d18)', borderRadius: 22, border: '1px solid rgba(255,255,255,0.09)', padding: '36px 32px', boxShadow: '0 32px 80px rgba(0,0,0,0.65)', animation: 'mIn 0.3s cubic-bezier(0.34,1.56,0.64,1)', color: '#fff', position: 'relative' }}>
          <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, width: 30, height: 30, cursor: 'pointer', color: 'rgba(255,255,255,0.45)', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>

          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 26 }}>
            <div style={{ width: 50, height: 50, borderRadius: 14, background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
            </div>
            <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.4px' }}>Azeel DM</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.38)', marginTop: 4 }}>{mode === 'login' ? 'Welcome back' : 'Create your free account'}</div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 4, marginBottom: 22 }}>
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} style={{ flex: 1, padding: '8px 0', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', background: mode === m ? `linear-gradient(135deg, ${PINK}, ${PURPLE})` : 'transparent', color: mode === m ? '#fff' : 'rgba(255,255,255,0.38)', transition: 'all 0.2s' }}>
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {/* Google */}
          <button onClick={loginWithGoogle} disabled={loading} style={{ width: '100%', padding: '11px', borderRadius: 10, border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#fff', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 18, transition: 'background 0.2s', fontFamily: 'inherit' }} onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.09)'; }} onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.04)'; }}>
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)' }}>or</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
          </div>

          {err && <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.22)', borderRadius: 9, padding: '9px 13px', marginBottom: 14, color: '#fca5a5', fontSize: 13, lineHeight: 1.4 }}>{err}</div>}

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'register' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>Full Name</label>
                <input className="ainp" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required style={inp} />
              </div>
            )}
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>Email</label>
              <input className="ainp" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required style={inp} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', display: 'block', marginBottom: 5 }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input className="ainp" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'register' ? 'Min 8 characters' : 'Password'} required style={{ ...inp, paddingRight: 42 }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: 0, display: 'flex' }}>
                  {showPw ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} style={{ marginTop: 4, width: '100%', padding: '12px', borderRadius: 10, border: 'none', background: loading ? 'rgba(225,48,108,0.3)' : `linear-gradient(135deg, ${PINK}, ${PURPLE})`, color: '#fff', fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 16px rgba(225,48,108,0.3)' }}>
              {loading ? <><Spinner size={16} />{mode === 'login' ? 'Signing in...' : 'Creating account...'}</> : (mode === 'login' ? 'Sign In' : 'Create Free Account')}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.22)', marginTop: 18, lineHeight: 1.6 }}>
            By continuing you agree to our <a href="#" style={{ color: 'rgba(225,48,108,0.7)', textDecoration: 'none' }}>Terms</a> &amp; <a href="#" style={{ color: 'rgba(225,48,108,0.7)', textDecoration: 'none' }}>Privacy Policy</a>
          </p>
        </div>
      </div>
    </>
  );
}
