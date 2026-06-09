import React, { useState, useEffect, useRef } from 'react';

const PINK = '#E1306C', PURPLE = '#833AB4';

// ── Animated DM flow demo ────────────────────────────────────
const DEMO = [
  { u: 'sarah_creates', av: 'SC', col: PINK, kw: 'RECIPE', dm: "Hey! 🎉 Here's your free recipe guide — enjoy!" },
  { u: 'mike_fitness', av: 'MF', col: '#405DE6', kw: 'WORKOUT', dm: "💪 Your free 30-day workout plan is ready!" },
  { u: 'fashion_julia', av: 'FJ', col: PURPLE, kw: 'DISCOUNT', dm: "🛍️ Use code VIP20 for 20% off — today only!" },
  { u: 'foodie_priya', av: 'FP', col: '#F77737', kw: 'EBOOK', dm: "📚 Your free ebook download link is inside!" },
];

function DemoFlow() {
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState<number[]>([]);
  const [dms, setDms] = useState<number[]>([]);

  useEffect(() => {
    let i = 0;
    const next = () => {
      if (i < DEMO.length) {
        const idx = i;
        setShown(s => [...s, idx]);
        setTimeout(() => setDms(d => [...d, idx]), 800);
        i++;
        setTimeout(next, 1200);
      } else {
        setTimeout(() => { setShown([]); setDms([]); i = 0; setTimeout(next, 600); }, 2500);
      }
    };
    const t = setTimeout(next, 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{ display: 'flex', gap: 16, width: '100%', maxWidth: 680, margin: '0 auto' }}>
      {/* Comments */}
      <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.07)', padding: 16, minHeight: 280 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1.5 }}>💬 Instagram Post Comments</div>
        {DEMO.map((d, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 12, opacity: shown.includes(i) ? 1 : 0, transform: shown.includes(i) ? 'none' : 'translateX(-16px)', transition: 'all 0.4s cubic-bezier(0.34,1.56,0.64,1)' }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: d.col, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#fff', flexShrink: 0 }}>{d.av}</div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{d.u}</div>
              <div style={{ fontSize: 13, background: 'rgba(255,255,255,0.07)', padding: '4px 10px', borderRadius: 10, marginTop: 3, color: 'rgba(255,255,255,0.9)', display: 'inline-block', fontWeight: 600 }}>{d.kw}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Arrow */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: 40 }}>
        <div style={{ width: 1, height: 30, background: `linear-gradient(to bottom, transparent, ${PINK})` }} />
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulse 2s ease-in-out infinite', boxShadow: `0 0 16px ${PINK}66` }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div style={{ fontSize: 8, color: PINK, fontWeight: 800, letterSpacing: 1 }}>INSTANT</div>
      </div>

      {/* DMs */}
      <div style={{ flex: 1, background: 'rgba(255,255,255,0.03)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.07)', padding: 16, minHeight: 280 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1.5 }}>📩 Auto DMs Sent</div>
        {DEMO.map((d, i) => (
          <div key={i} style={{ marginBottom: 12, opacity: dms.includes(i) ? 1 : 0, transform: dms.includes(i) ? 'none' : 'translateX(16px)', transition: 'all 0.4s cubic-bezier(0.34,1.56,0.64,1)' }}>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>→ @{d.u}</div>
            <div style={{ background: `linear-gradient(135deg, rgba(225,48,108,0.15), rgba(131,58,180,0.15))`, border: '1px solid rgba(225,48,108,0.25)', borderRadius: 10, padding: '8px 12px' }}>
              <div style={{ fontSize: 12, color: '#fff', lineHeight: 1.4 }}>{d.dm}</div>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ color: '#4ade80' }}>✓✓</span> Delivered · Just now
              </div>
            </div>
          </div>
        ))}
      </div>
      <style>{`@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}`}</style>
    </div>
  );
}

// ── Animated counter ─────────────────────────────────────────
function Counter({ end, suffix = '' }: { end: number; suffix?: string }) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      let s = 0; const step = end / 50;
      const t = setInterval(() => { s = Math.min(s + step, end); setN(Math.floor(s)); if (s >= end) clearInterval(t); }, 30);
    }, { threshold: 0.5 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [end]);
  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}

// ── Main ──────────────────────────────────────────────────────
export default function LandingPage({ onAuth }: { onAuth(m: 'login' | 'register'): void }) {
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => { const h = () => setScrollY(window.scrollY); window.addEventListener('scroll', h, { passive: true }); return () => window.removeEventListener('scroll', h); }, []);

  const features = [
    { icon: '💬', t: 'Comment → DM', d: 'Keyword in comment → instant DM. Zero delay, zero manual work.' },
    { icon: '🔒', t: 'Follow Gate', d: 'Only DM followers. Non-followers get a polite nudge to follow first.' },
    { icon: '🤖', t: 'AI Autopilot', d: 'Gemini AI crafts personalized replies for each commenter automatically.' },
    { icon: '📊', t: 'Analytics', d: 'Real-time delivery rates, DM counts, follower growth, and timeline charts.' },
    { icon: '🎯', t: 'Smart Keywords', d: 'Exact, contains, or starts-with matching. Multiple keywords per automation.' },
    { icon: '⚡', t: 'Story Mentions', d: 'Auto-DM users who mention you in their Instagram Stories.' },
    { icon: '🔄', t: 'Unique DM Control', d: 'Never DM the same person twice. Cooldown periods and daily quotas.' },
    { icon: '🛡️', t: 'Rate Limit Safe', d: 'Built-in throttling to keep your account safe from Instagram limits.' },
  ];

  const steps = [
    { n: 1, t: 'Connect Instagram', d: 'Add your Creator or Business account via Meta OAuth.' },
    { n: 2, t: 'Create Automation', d: 'Set keywords (like "RECIPE"), write your DM, toggle follow-gate.' },
    { n: 3, t: 'Watch DMs Flow', d: 'Every matching comment triggers an instant DM. Watch subscribers grow.' },
  ];

  const plans = [
    { name: 'Free', price: '₹0', per: '/mo', features: ['100 DMs/month', '1 automation', 'Comment triggers', 'Basic analytics', 'Email support'], cta: 'Get Started Free', popular: false },
    { name: 'Pro', price: '₹2,900', per: '/mo', features: ['5,000 DMs/month', 'Unlimited automations', 'AI Autopilot replies', 'Follow gate', 'Story mentions', 'Advanced analytics', 'Priority support'], cta: 'Start Pro', popular: true },
    { name: 'Enterprise', price: '₹9,900', per: '/mo', features: ['Unlimited DMs', 'Multiple accounts', 'Custom webhook', 'White-label ready', 'Dedicated manager', 'SLA guarantee', 'API access'], cta: 'Go Enterprise', popular: false },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#09080e', color: '#fff', fontFamily: 'Inter, -apple-system, sans-serif', overflowX: 'hidden' }}>
      <style>{`
        *{box-sizing:border-box}
        ::selection{background:rgba(225,48,108,0.35)}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:${PINK};border-radius:4px}
        @keyframes fadeUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
      `}</style>

      {/* NAV */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '14px 40px', background: scrollY > 50 ? 'rgba(9,8,14,0.92)' : 'transparent', backdropFilter: scrollY > 50 ? 'blur(20px)' : 'none', borderBottom: scrollY > 50 ? '1px solid rgba(255,255,255,0.06)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'all 0.3s' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.4px' }}>Azeel DM</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={() => onAuth('login')} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.65)', fontSize: 14, cursor: 'pointer', padding: '8px 16px', borderRadius: 8, fontFamily: 'inherit', transition: 'color 0.2s' }} onMouseEnter={e => (e.target as any).style.color = '#fff'} onMouseLeave={e => (e.target as any).style.color = 'rgba(255,255,255,0.65)'}>Sign In</button>
          <button onClick={() => onAuth('register')} style={{ background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, border: 'none', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer', padding: '9px 20px', borderRadius: 10, fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(225,48,108,0.35)', transition: 'transform 0.15s, box-shadow 0.15s' }} onMouseEnter={e => { (e.target as any).style.transform = 'translateY(-1px)'; (e.target as any).style.boxShadow = '0 6px 20px rgba(225,48,108,0.45)'; }} onMouseLeave={e => { (e.target as any).style.transform = ''; (e.target as any).style.boxShadow = '0 4px 14px rgba(225,48,108,0.35)'; }}>Get Started Free</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '120px 24px 80px', textAlign: 'center', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '15%', left: '5%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(225,48,108,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '15%', right: '5%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(131,58,180,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: `rgba(225,48,108,0.1)`, border: `1px solid rgba(225,48,108,0.25)`, borderRadius: 100, padding: '5px 14px', marginBottom: 24, animation: 'fadeUp 0.5s ease-out' }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: PINK, display: 'inline-block', animation: 'pulse 2s ease-in-out infinite' }} />
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: 500 }}>The #1 ManyChat Alternative for Instagram</span>
        </div>

        <h1 style={{ fontSize: 'clamp(40px, 7vw, 78px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-2.5px', margin: '0 0 20px', animation: 'fadeUp 0.5s ease-out 0.1s both', maxWidth: 860 }}>
          Turn Every Comment<br />Into an Instant{' '}
          <span style={{ background: `linear-gradient(135deg, ${PINK}, ${PURPLE}, #F77737)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>DM Sale</span>
        </h1>

        <p style={{ fontSize: 'clamp(16px, 2vw, 20px)', color: 'rgba(255,255,255,0.5)', maxWidth: 560, lineHeight: 1.65, margin: '0 0 36px', animation: 'fadeUp 0.5s ease-out 0.2s both' }}>
          When someone comments a keyword on your Instagram post, they automatically receive a personalized DM. Instantly. Zero manual work.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', animation: 'fadeUp 0.5s ease-out 0.3s both' }}>
          <button onClick={() => onAuth('register')} style={{ background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, border: 'none', color: '#fff', fontSize: 16, fontWeight: 700, padding: '14px 32px', borderRadius: 12, cursor: 'pointer', boxShadow: `0 8px 30px rgba(225,48,108,0.4)`, transition: 'all 0.2s', fontFamily: 'inherit' }} onMouseEnter={e => { (e.target as any).style.transform = 'translateY(-2px)'; (e.target as any).style.boxShadow = `0 12px 40px rgba(225,48,108,0.5)`; }} onMouseLeave={e => { (e.target as any).style.transform = ''; (e.target as any).style.boxShadow = `0 8px 30px rgba(225,48,108,0.4)`; }}>
            Start Free — No Card Required →
          </button>
          <button onClick={() => onAuth('login')} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 15, fontWeight: 500, padding: '14px 26px', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }} onMouseEnter={e => (e.target as any).style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={e => (e.target as any).style.background = 'rgba(255,255,255,0.06)'}>Sign In</button>
        </div>

        <div style={{ marginTop: 64, animation: 'fadeUp 0.5s ease-out 0.4s both', width: '100%' }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginBottom: 14, textTransform: 'uppercase', letterSpacing: 2, fontWeight: 700 }}>Live Demo</div>
          <DemoFlow />
        </div>
      </section>

      {/* STATS */}
      <section style={{ padding: '60px 40px', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 40, textAlign: 'center' }}>
          {[{ n: 50000, s: '+', l: 'DMs Sent Daily' }, { n: 98, s: '%', l: 'Delivery Rate' }, { n: 3200, s: '+', l: 'Creators' }, { n: 0, s: '< 1s', l: 'Response Time' }].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 900, background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-1px' }}>
                {s.n > 0 ? <><Counter end={s.n} />{s.s}</> : s.s}
              </div>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: 6, fontWeight: 500 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: '100px 40px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, color: PINK, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>How It Works</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, letterSpacing: '-1px', margin: 0 }}>Up and running in 3 minutes</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {steps.map((s, i) => (
            <div key={i} style={{ background: '#111018', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: 28, position: 'relative', overflow: 'hidden', cursor: 'default', transition: 'border-color 0.2s, transform 0.2s' }} onMouseEnter={e => { (e.currentTarget as any).style.borderColor = `rgba(225,48,108,0.35)`; (e.currentTarget as any).style.transform = 'translateY(-4px)'; }} onMouseLeave={e => { (e.currentTarget as any).style.borderColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as any).style.transform = ''; }}>
              <div style={{ position: 'absolute', top: 12, right: 20, fontSize: 72, fontWeight: 900, color: 'rgba(255,255,255,0.03)', fontFamily: 'monospace', lineHeight: 1 }}>0{s.n}</div>
              <div style={{ width: 42, height: 42, borderRadius: 11, background: `rgba(225,48,108,0.15)`, border: `1px solid rgba(225,48,108,0.25)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, color: PINK, marginBottom: 18 }}>{s.n}</div>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 10px', letterSpacing: '-0.2px' }}>{s.t}</h3>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, margin: 0 }}>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section style={{ padding: '80px 40px', background: 'rgba(255,255,255,0.015)', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <div style={{ fontSize: 12, color: PINK, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>Features</div>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 800, letterSpacing: '-1px', margin: 0 }}>Everything you need to automate Instagram</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
            {features.map((f, i) => (
              <div key={i} style={{ background: '#111018', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 20, display: 'flex', gap: 14, transition: 'border-color 0.2s' }} onMouseEnter={e => (e.currentTarget as any).style.borderColor = 'rgba(225,48,108,0.3)'} onMouseLeave={e => (e.currentTarget as any).style.borderColor = 'rgba(255,255,255,0.07)'}>
                <div style={{ fontSize: 24, flexShrink: 0 }}>{f.icon}</div>
                <div><div style={{ fontSize: 14, fontWeight: 700, marginBottom: 5 }}>{f.t}</div><div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', lineHeight: 1.55 }}>{f.d}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section style={{ padding: '100px 40px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, color: PINK, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>Pricing</div>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 800, letterSpacing: '-1px', margin: '0 0 12px' }}>Simple, transparent pricing</h2>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 15, margin: 0 }}>Pay with Razorpay — UPI, cards, net banking accepted</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {plans.map((p, i) => (
            <div key={i} style={{ background: p.popular ? 'linear-gradient(145deg, rgba(225,48,108,0.08), rgba(131,58,180,0.08))' : '#111018', border: p.popular ? '2px solid rgba(225,48,108,0.45)' : '1px solid rgba(255,255,255,0.07)', borderRadius: 20, padding: 28, position: 'relative' }}>
              {p.popular && <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, fontSize: 10, fontWeight: 800, color: '#fff', padding: '4px 14px', borderRadius: 100, whiteSpace: 'nowrap', letterSpacing: 1 }}>MOST POPULAR</div>}
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>{p.name}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 22 }}>
                <span style={{ fontSize: 36, fontWeight: 900, letterSpacing: '-2px' }}>{p.price}</span>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)' }}>{p.per}</span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px' }}>
                {p.features.map((f, j) => (
                  <li key={j} style={{ display: 'flex', gap: 10, fontSize: 13, color: 'rgba(255,255,255,0.72)', marginBottom: 10, alignItems: 'center' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button onClick={() => onAuth('register')} style={{ width: '100%', background: p.popular ? `linear-gradient(135deg, ${PINK}, ${PURPLE})` : 'rgba(255,255,255,0.06)', border: p.popular ? 'none' : '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: 14, fontWeight: 700, padding: '12px', borderRadius: 10, cursor: 'pointer', fontFamily: 'inherit', transition: 'opacity 0.2s' }} onMouseEnter={e => (e.target as any).style.opacity = '0.85'} onMouseLeave={e => (e.target as any).style.opacity = '1'}>{p.cta}</button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '80px 40px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <h2 style={{ fontSize: 'clamp(26px, 4vw, 44px)', fontWeight: 900, letterSpacing: '-1.5px', margin: '0 0 14px' }}>Ready to grow on Instagram?</h2>
        <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.45)', margin: '0 0 32px' }}>Join 3,200+ creators using Azeel DM</p>
        <button onClick={() => onAuth('register')} style={{ background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, border: 'none', color: '#fff', fontSize: 16, fontWeight: 700, padding: '16px 40px', borderRadius: 14, cursor: 'pointer', boxShadow: `0 8px 32px rgba(225,48,108,0.4)`, fontFamily: 'inherit', transition: 'all 0.2s' }} onMouseEnter={e => { (e.target as any).style.transform = 'translateY(-3px)'; (e.target as any).style.boxShadow = `0 16px 48px rgba(225,48,108,0.5)`; }} onMouseLeave={e => { (e.target as any).style.transform = ''; (e.target as any).style.boxShadow = `0 8px 32px rgba(225,48,108,0.4)`; }}>
          Get Started Free — No Credit Card →
        </button>
      </section>

      {/* FOOTER */}
      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '28px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 26, height: 26, borderRadius: 7, background: `linear-gradient(135deg, ${PINK}, ${PURPLE})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="white"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Azeel DM</span>
          <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: 13 }}>© 2024</span>
        </div>
        <div style={{ display: 'flex', gap: 20, fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
          {['Privacy', 'Terms', 'Support'].map(l => <a key={l} href="#" style={{ color: 'inherit', textDecoration: 'none' }}>{l}</a>)}
        </div>
      </footer>
    </div>
  );
}
