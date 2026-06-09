import React from 'react';

// ─── Colors ──────────────────────────────────────────────────
export const C = {
  pink: '#E1306C', purple: '#833AB4', orange: '#F77737',
  bg: '#09080e', card: '#111018', border: 'rgba(255,255,255,0.07)',
  text: '#fff', muted: 'rgba(255,255,255,0.45)',
  green: '#22c55e', yellow: '#eab308', red: '#ef4444',
};

// ─── Button ───────────────────────────────────────────────────
type BtnVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
type BtnSize = 'xs' | 'sm' | 'md' | 'lg';

export function Btn({ children, onClick, variant = 'primary', size = 'md', disabled, full, style: sx, type = 'button' }: {
  children: React.ReactNode; onClick?: () => void; variant?: BtnVariant;
  size?: BtnSize; disabled?: boolean; full?: boolean; style?: React.CSSProperties; type?: 'button' | 'submit';
}) {
  const vs: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: `linear-gradient(135deg, ${C.pink}, ${C.purple})`, border: 'none', color: '#fff', boxShadow: '0 4px 15px rgba(225,48,108,0.3)' },
    secondary: { background: 'rgba(255,255,255,0.06)', border: `1px solid ${C.border}`, color: 'rgba(255,255,255,0.8)' },
    danger: { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' },
    ghost: { background: 'transparent', border: 'none', color: C.muted },
    success: { background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80' },
  };
  const ss: Record<BtnSize, React.CSSProperties> = {
    xs: { fontSize: 11, padding: '4px 10px', borderRadius: 6, fontWeight: 600 },
    sm: { fontSize: 12, padding: '7px 14px', borderRadius: 8, fontWeight: 600 },
    md: { fontSize: 14, padding: '10px 20px', borderRadius: 10, fontWeight: 600 },
    lg: { fontSize: 15, padding: '13px 28px', borderRadius: 12, fontWeight: 700 },
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...vs[variant], ...ss[size], cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1, width: full ? '100%' : undefined, transition: 'all 0.15s', fontFamily: 'inherit', ...sx }}
      onMouseEnter={e => { if (!disabled) { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLElement).style.filter = 'brightness(1.1)'; } }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.filter = ''; }}>
      {children}
    </button>
  );
}

// ─── Card ─────────────────────────────────────────────────────
export function Card({ children, style: sx, hover }: { children: React.ReactNode; style?: React.CSSProperties; hover?: boolean }) {
  const [hov, setHov] = React.useState(false);
  return (
    <div style={{ background: C.card, border: `1px solid ${hover && hov ? 'rgba(225,48,108,0.25)' : C.border}`, borderRadius: 16, transition: 'border-color 0.2s, transform 0.2s', ...(hover && hov ? { transform: 'translateY(-2px)' } : {}), ...sx }}
      onMouseEnter={() => hover && setHov(true)} onMouseLeave={() => hover && setHov(false)}>
      {children}
    </div>
  );
}

// ─── Badge ────────────────────────────────────────────────────
export function Badge({ label, color = 'gray' }: { label: string; color?: 'green' | 'yellow' | 'red' | 'blue' | 'purple' | 'gray' }) {
  const cs = { green: ['rgba(34,197,94,0.15)', '#4ade80'], yellow: ['rgba(234,179,8,0.15)', '#fbbf24'], red: ['rgba(239,68,68,0.15)', '#f87171'], blue: ['rgba(59,130,246,0.15)', '#60a5fa'], purple: ['rgba(131,58,180,0.15)', '#c084fc'], gray: ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.45)'] } as Record<string, string[]>;
  const [bg, fg] = cs[color] || cs.gray;
  return <span style={{ background: bg, color: fg, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 100, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{label}</span>;
}

// ─── Status Badge ─────────────────────────────────────────────
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, 'green' | 'yellow' | 'red' | 'gray'> = { active: 'green', sent: 'green', paused: 'yellow', skipped: 'yellow', draft: 'gray', failed: 'red' };
  return <Badge label={status} color={map[status] || 'gray'} />;
}

// ─── Input ────────────────────────────────────────────────────
export function Input({ label, value, onChange, placeholder, type = 'text', required, minLength, style: sx, rows }: {
  label?: string; value: string; onChange(v: string): void; placeholder?: string;
  type?: string; required?: boolean; minLength?: number; style?: React.CSSProperties; rows?: number;
}) {
  const s: React.CSSProperties = { width: '100%', padding: '10px 14px', borderRadius: 9, border: `1.5px solid ${C.border}`, background: 'rgba(255,255,255,0.04)', color: C.text, fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.2s', ...sx };
  return (
    <div>
      {label && <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}{required && <span style={{ color: C.pink }}> *</span>}</label>}
      {rows ? (
        <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} style={{ ...s, resize: 'vertical', minHeight: rows * 24 }} />
      ) : (
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} required={required} minLength={minLength} style={s}
          onFocus={e => e.target.style.borderColor = 'rgba(225,48,108,0.5)'}
          onBlur={e => e.target.style.borderColor = C.border} />
      )}
    </div>
  );
}

// ─── Select ───────────────────────────────────────────────────
export function Select({ label, value, onChange, options }: { label?: string; value: string; onChange(v: string): void; options: { value: string; label: string }[]; }) {
  return (
    <div>
      {label && <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: C.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</label>}
      <select value={value} onChange={e => onChange(e.target.value)} style={{ width: '100%', padding: '10px 14px', borderRadius: 9, border: `1.5px solid ${C.border}`, background: C.card, color: C.text, fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', cursor: 'pointer' }}
        onFocus={e => e.target.style.borderColor = 'rgba(225,48,108,0.5)'}
        onBlur={e => e.target.style.borderColor = C.border}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

// ─── Toggle ───────────────────────────────────────────────────
export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange(v: boolean): void; label: string; desc?: string; }) {
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', padding: '10px 0' }}>
      <div onClick={() => onChange(!checked)} style={{ width: 40, height: 22, borderRadius: 11, background: checked ? `linear-gradient(135deg, ${C.pink}, ${C.purple})` : 'rgba(255,255,255,0.12)', position: 'relative', transition: 'background 0.25s', flexShrink: 0, marginTop: 2 }}>
        <div style={{ position: 'absolute', top: 3, left: checked ? 21 : 3, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left 0.25s', boxShadow: '0 1px 4px rgba(0,0,0,0.4)' }} />
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.text, lineHeight: 1.3 }}>{label}</div>
        {desc && <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{desc}</div>}
      </div>
    </label>
  );
}

// ─── Modal ────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width = 560 }: { title: string; onClose(): void; children: React.ReactNode; width?: number; }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: width, background: '#13111a', borderRadius: 20, border: `1px solid rgba(255,255,255,0.1)`, boxShadow: '0 30px 80px rgba(0,0,0,0.6)', animation: 'modalIn 0.25s cubic-bezier(0.34,1.56,0.64,1)', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: '-0.3px' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', color: C.muted, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>
        <div style={{ overflowY: 'auto', padding: 24, flex: 1 }}>
          {children}
        </div>
      </div>
      <style>{`@keyframes modalIn{from{opacity:0;transform:scale(0.96) translateY(12px)}to{opacity:1;transform:scale(1) translateY(0)}}`}</style>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────
export function Empty({ icon, title, desc, action }: { icon: string; title: string; desc: string; action?: React.ReactNode }) {
  return (
    <div style={{ textAlign: 'center', padding: '72px 24px' }}>
      <div style={{ fontSize: 52, marginBottom: 16 }}>{icon}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'rgba(255,255,255,0.6)', marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 14, color: C.muted, marginBottom: 24, maxWidth: 360, margin: '0 auto 24px' }}>{desc}</div>
      {action}
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────
export function Spinner({ size = 20 }: { size?: number }) {
  return <div style={{ width: size, height: size, borderRadius: '50%', border: `2px solid rgba(255,255,255,0.1)`, borderTopColor: C.pink, animation: 'spin 0.8s linear infinite', flexShrink: 0 }}>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;
}

// ─── Stat Card ────────────────────────────────────────────────
export function StatCard({ icon, label, value, sub, trend, color = C.pink }: { icon: string; label: string; value: string | number; sub?: string; trend?: number; color?: string }) {
  return (
    <Card style={{ padding: '20px 22px' }} hover>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{icon}</div>
        {trend !== undefined && <span style={{ fontSize: 11, fontWeight: 700, color: trend >= 0 ? C.green : C.red }}>{trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%</span>}
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-1px', marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: `${color}99`, marginTop: 4 }}>{sub}</div>}
    </Card>
  );
}
