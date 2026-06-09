import React, { useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import LandingPage from './pages/LandingPage';
import AuthModal from './pages/AuthModal';
import Dashboard from './pages/Dashboard';

function Inner() {
  const { user, loading } = useAuth();
  const [modal, setModal] = useState<{ open: boolean; mode: 'login' | 'register' }>({ open: false, mode: 'login' });
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#09080e' }}>
      <div style={{ textAlign: 'center', color: 'white', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, #E1306C, #833AB4)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="white"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
        </div>
        <div style={{ fontSize: 14, opacity: 0.4 }}>Loading Azeel DM...</div>
      </div>
    </div>
  );
  if (user) return <Dashboard />;
  return (
    <>
      <LandingPage onAuth={(m) => setModal({ open: true, mode: m })} />
      {modal.open && <AuthModal initialMode={modal.mode} onClose={() => setModal({ open: false, mode: 'login' })} />}
    </>
  );
}

export default function App() {
  return <AuthProvider><Inner /></AuthProvider>;
}
