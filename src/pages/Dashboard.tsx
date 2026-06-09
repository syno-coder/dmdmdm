import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useApi } from '../hooks/useApi';
import { Btn, Card, Badge, StatusBadge, Input, Select, Toggle, Modal, Empty, Spinner, StatCard, C } from '../components/ui';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

// ─── Types ────────────────────────────────────────────────────
interface Account { id: string; ig_username: string; followers_count: number; avatar_url: string; is_active: boolean; account_type: string; }
interface Automation { id: string; name: string; status: string; trigger_type: string; trigger_keywords: string[]; dm_sent_count: number; dm_message: string; require_follow: boolean; trigger_on_any_comment: boolean; keyword_match_type: string; auto_reply_comment: boolean; comment_reply_text: string; not_follower_action: string; not_follower_message: string; dm_buttons: any[]; is_autopilot: boolean; autopilot_prompt: string; unique_users_only: boolean; ig_account_id: string; }
interface Log { id: string; recipient_username: string; automation_name?: string; trigger_type: string; trigger_comment?: string; message_sent: string; was_follower: boolean; status: string; sent_at: string; error_message?: string; }
interface Subscriber { id: string; subscriber_username: string; is_follower: boolean; interaction_count: number; last_interaction_at: string; tags: string[]; opted_out: boolean; }
interface Analytics { activeAutomations: number; totalDMsSent: number; planLimit: number; subscriberCount: number; deliveryRate: number; followersGained: number; timeline: { date: string; sent: number; skipped: number }[]; }

// ─── Automation Form ──────────────────────────────────────────
function AutoForm({ initial, accounts, onSave, onClose }: { initial?: Partial<Automation>; accounts: Account[]; onSave(d: any): Promise<void>; onClose(): void; }) {
  const [f, setF] = useState({
    name: initial?.name || '',
    trigger_type: initial?.trigger_type || 'comment',
    trigger_keywords: (initial?.trigger_keywords || []).join(', '),
    keyword_match_type: initial?.keyword_match_type || 'contains',
    trigger_on_any_comment: initial?.trigger_on_any_comment || false,
    require_follow: initial?.require_follow || false,
    not_follower_action: initial?.not_follower_action || 'send_follow_message',
    not_follower_message: initial?.not_follower_message || 'Hey! Follow us first to get this exclusive content 💙',
    dm_message: initial?.dm_message || '',
    auto_reply_comment: initial?.auto_reply_comment || false,
    comment_reply_text: initial?.comment_reply_text || '',
    unique_users_only: initial?.unique_users_only !== false,
    is_autopilot: initial?.is_autopilot || false,
    autopilot_prompt: initial?.autopilot_prompt || '',
    ig_account_id: initial?.ig_account_id || accounts[0]?.id || '',
    status: initial?.status || 'active',
    ...(initial?.id ? { id: initial.id } : {}),
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!f.name.trim()) return alert('Name required');
    if (!f.is_autopilot && !f.dm_message.trim()) return alert('DM message required (or enable AI Autopilot)');
    setSaving(true);
    await onSave({ ...f, trigger_keywords: f.trigger_keywords.split(',').map(k => k.trim()).filter(Boolean), dm_buttons: [] });
    setSaving(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Input label="Campaign Name *" value={f.name} onChange={v => setF({ ...f, name: v })} placeholder="e.g. Free Ebook Promo" required />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Select label="Trigger Type" value={f.trigger_type} onChange={v => setF({ ...f, trigger_type: v })} options={[
          { value: 'comment', label: '💬 Comment Keyword' },
          { value: 'dm_keyword', label: '📩 DM Keyword' },
          { value: 'story_mention', label: '📸 Story Mention' },
          { value: 'reel_comment', label: '🎬 Reel Comment' },
        ]} />
        <Select label="Match Type" value={f.keyword_match_type} onChange={v => setF({ ...f, keyword_match_type: v })} options={[
          { value: 'contains', label: 'Contains keyword' },
          { value: 'exact', label: 'Exact match' },
          { value: 'starts_with', label: 'Starts with' },
        ]} />
      </div>

      {accounts.length > 0 && (
        <Select label="Instagram Account" value={f.ig_account_id} onChange={v => setF({ ...f, ig_account_id: v })} options={accounts.map(a => ({ value: a.id, label: `@${a.ig_username}` }))} />
      )}

      <Input label="Trigger Keywords (comma separated)" value={f.trigger_keywords} onChange={v => setF({ ...f, trigger_keywords: v })} placeholder="RECIPE, EBOOK, FREE, LINK" />
      <div style={{ fontSize: 11, color: C.muted, marginTop: -12 }}>When a comment contains any of these, the DM is sent.</div>

      <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: '4px 4px 4px 14px' }}>
        <Toggle checked={f.trigger_on_any_comment} onChange={v => setF({ ...f, trigger_on_any_comment: v })} label="Trigger on ANY comment" desc="Ignore keywords — DM every commenter" />
        <Toggle checked={f.require_follow} onChange={v => setF({ ...f, require_follow: v })} label="Follow Gate" desc="Only DM if user follows you" />
        <Toggle checked={f.unique_users_only} onChange={v => setF({ ...f, unique_users_only: v })} label="One DM per user" desc="Never DM the same person twice" />
        <Toggle checked={f.auto_reply_comment} onChange={v => setF({ ...f, auto_reply_comment: v })} label="Auto-reply to comment" desc="Also reply to the comment publicly" />
        <Toggle checked={f.is_autopilot} onChange={v => setF({ ...f, is_autopilot: v })} label="🤖 AI Autopilot" desc="Let Gemini AI write personalized DMs" />
      </div>

      {f.require_follow && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Select label="Non-Follower Action" value={f.not_follower_action} onChange={v => setF({ ...f, not_follower_action: v })} options={[
            { value: 'send_follow_message', label: 'Send follow-gate message' },
            { value: 'skip', label: 'Skip silently' },
          ]} />
          {f.not_follower_action === 'send_follow_message' && (
            <Input label="Follow Gate Message" value={f.not_follower_message} onChange={v => setF({ ...f, not_follower_message: v })} placeholder="Follow us first to unlock this!" rows={2} />
          )}
        </div>
      )}

      {f.auto_reply_comment && (
        <Input label="Comment Reply Text" value={f.comment_reply_text} onChange={v => setF({ ...f, comment_reply_text: v })} placeholder="Just sent you a DM! 📬" />
      )}

      {f.is_autopilot ? (
        <Input label="AI System Prompt (optional)" value={f.autopilot_prompt} onChange={v => setF({ ...f, autopilot_prompt: v })} placeholder="You are a helpful brand assistant. Keep replies short and friendly." rows={3} />
      ) : (
        <Input label="DM Message *" value={f.dm_message} onChange={v => setF({ ...f, dm_message: v })} placeholder="Hey! 🎉 Here's your free guide: [link]. Enjoy!" rows={4} />
      )}

      <Select label="Status" value={f.status} onChange={v => setF({ ...f, status: v })} options={[
        { value: 'active', label: '🟢 Active (live)' },
        { value: 'paused', label: '⏸ Paused' },
        { value: 'draft', label: '📝 Draft' },
      ]} />

      <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
        <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
        <Btn onClick={save} disabled={saving} style={{ flex: 1, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: 8 }}>
          {saving ? <><Spinner size={14} />Saving...</> : (initial?.id ? '✓ Save Changes' : '✓ Create Automation')}
        </Btn>
      </div>
    </div>
  );
}

// ─── Billing Modal ────────────────────────────────────────────
function BillingModal({ onClose, onSuccess }: { onClose(): void; onSuccess(): void }) {
  const { token } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const pay = async (plan: string, label: string) => {
    setLoading(plan); setErr('');
    try {
      const r = await fetch('/api/billing/create-order', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plan }),
      });
      const order = await r.json();
      if (!r.ok) throw new Error(order.error || 'Failed to create order');

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      document.body.appendChild(script);
      script.onload = () => {
        const rzp = new (window as any).Razorpay({
          key: order.keyId, amount: order.amount, currency: order.currency,
          name: 'Azeel DM', description: `${label} Plan`, order_id: order.orderId,
          theme: { color: '#E1306C' },
          handler: async (resp: any) => {
            const vr = await fetch('/api/billing/verify-payment', {
              method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ ...resp, plan }),
            });
            if (vr.ok) { onSuccess(); onClose(); }
            else setErr('Payment verification failed');
          },
        });
        rzp.open();
      };
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(null); }
  };

  const plans = [
    { id: 'pro', name: 'Pro', price: '₹2,900', per: '/month', features: ['5,000 DMs/month', 'Unlimited automations', 'AI Autopilot', 'Follow gate', 'Priority support'], highlight: true },
    { id: 'enterprise', name: 'Enterprise', price: '₹9,900', per: '/month', features: ['Unlimited DMs', 'Multiple accounts', 'API access', 'Dedicated support', 'SLA guarantee'], highlight: false },
  ];

  return (
    <Modal title="Upgrade Your Plan" onClose={onClose} width={640}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {plans.map(p => (
          <div key={p.id} style={{ background: p.highlight ? 'linear-gradient(135deg, rgba(225,48,108,0.1), rgba(131,58,180,0.1))' : 'rgba(255,255,255,0.03)', border: p.highlight ? '1.5px solid rgba(225,48,108,0.4)' : '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{p.name}</div>
            <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-1px', marginBottom: 16 }}>{p.price}<span style={{ fontSize: 13, fontWeight: 400, color: C.muted }}>{p.per}</span></div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px' }}>
              {p.features.map((f, i) => (
                <li key={i} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'rgba(255,255,255,0.7)', marginBottom: 8, alignItems: 'center' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                  {f}
                </li>
              ))}
            </ul>
            <Btn full onClick={() => pay(p.id, p.name)} disabled={!!loading} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {loading === p.id ? <><Spinner size={14} />Processing...</> : `Upgrade to ${p.name}`}
            </Btn>
          </div>
        ))}
      </div>
      {err && <div style={{ marginTop: 14, color: '#f87171', fontSize: 13, textAlign: 'center' }}>{err}</div>}
      <div style={{ marginTop: 16, textAlign: 'center', fontSize: 12, color: C.muted }}>Secure payment via Razorpay · UPI, Cards, Net Banking accepted</div>
    </Modal>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────
const NAV = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'automations', icon: '⚡', label: 'Automations' },
  { id: 'accounts', icon: '📱', label: 'Accounts' },
  { id: 'logs', icon: '📬', label: 'DM Logs' },
  { id: 'subscribers', icon: '👥', label: 'Subscribers' },
  { id: 'simulator', icon: '🧪', label: 'Simulator' },
  { id: 'billing', icon: '💳', label: 'Billing' },
];

// ─── Main Dashboard ───────────────────────────────────────────
export default function Dashboard() {
  const { user, logout, refreshUser } = useAuth();
  const api = useApi();
  const [tab, setTab] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [autoModal, setAutoModal] = useState(false);
  const [editAuto, setEditAuto] = useState<Automation | undefined>();
  const [accModal, setAccModal] = useState(false);
  const [billingModal, setBillingModal] = useState(false);
  const [simState, setSim] = useState({ username: 'test_user', trigger: 'comment', text: '', isFollower: true });
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const load = useCallback(async () => {
    try {
      const [a, au, l, s, an] = await Promise.all([api.get('/api/accounts'), api.get('/api/automations'), api.get('/api/logs'), api.get('/api/subscribers'), api.get('/api/analytics')]);
      setAccounts(a); setAutomations(au); setLogs(l); setSubscribers(s); setAnalytics(an);
    } catch (e) { console.error(e); }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  const saveAuto = async (data: any) => { await api.post('/api/automations', data); setAutoModal(false); setEditAuto(undefined); showToast('✅ Automation saved!'); await load(); };
  const delAuto = async (id: string) => { if (!confirm('Delete this automation?')) return; await api.del(`/api/automations/${id}`); showToast('🗑 Automation deleted'); await load(); };
  const toggleAuto = async (a: Automation) => { await api.patch(`/api/automations/${a.id}/status`, { status: a.status === 'active' ? 'paused' : 'active' }); await load(); };
  const delAccount = async (id: string) => { if (!confirm('Disconnect this account?')) return; await api.del(`/api/accounts/${id}`); showToast('Account disconnected'); await load(); };
  const clearLogs = async () => { if (!confirm('Clear all logs?')) return; await api.del('/api/logs'); showToast('Logs cleared'); await load(); };
  const optOut = async (id: string) => { await api.patch(`/api/subscribers/${id}/opt-out`, {}); showToast('Subscriber opted out'); await load(); };

  const runSim = async () => {
    setSimLoading(true); setSimResult(null);
    try { setSimResult(await api.post('/api/simulate', simState)); }
    catch (e: any) { setSimResult({ error: e.message }); }
    setSimLoading(false);
  };

  // Connect account form state
  const [accForm, setAccForm] = useState({ ig_username: '', followers_count: '', account_type: 'creator' });
  const connectAcc = async () => {
    if (!accForm.ig_username.trim()) return;
    await api.post('/api/accounts/connect', accForm);
    setAccModal(false); setAccForm({ ig_username: '', followers_count: '', account_type: 'creator' });
    showToast('✅ Account connected!'); await load();
  };

  const planColor = { free: '#6B7280', pro: C.pink, enterprise: C.purple }[user?.plan || 'free'] || '#6B7280';

  // ─── Layout ──────────────────────────────────────────────────
  return (
    <>
      <style>{`
        *{box-sizing:border-box} ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:4px}
        select option{background:#13111a} @keyframes toastIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
      `}</style>
      <div style={{ display: 'flex', height: '100vh', background: C.bg, color: '#fff', fontFamily: 'Inter, -apple-system, sans-serif', fontSize: 14, overflow: 'hidden' }}>

        {/* SIDEBAR */}
        <div style={{ width: collapsed ? 60 : 220, background: '#0c0b14', borderRight: `1px solid ${C.border}`, display: 'flex', flexDirection: 'column', transition: 'width 0.22s ease', flexShrink: 0, overflow: 'hidden' }}>
          {/* Logo */}
          <div style={{ padding: collapsed ? '18px 12px' : '18px 16px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg, ${C.pink}, ${C.purple})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
            </div>
            {!collapsed && <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.3px', whiteSpace: 'nowrap' }}>Azeel DM</span>}
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
            {NAV.map(n => (
              <button key={n.id} onClick={() => setTab(n.id)} title={collapsed ? n.label : ''} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: collapsed ? '10px 0' : '9px 12px', justifyContent: collapsed ? 'center' : 'flex-start', borderRadius: 9, border: 'none', cursor: 'pointer', marginBottom: 2, textAlign: 'left', fontFamily: 'inherit', fontSize: 13, fontWeight: tab === n.id ? 600 : 400, whiteSpace: 'nowrap', overflow: 'hidden', transition: 'all 0.15s', background: tab === n.id ? 'linear-gradient(135deg, rgba(225,48,108,0.18), rgba(131,58,180,0.12))' : 'transparent', color: tab === n.id ? '#fff' : 'rgba(255,255,255,0.42)', borderLeft: tab === n.id ? `2px solid ${C.pink}` : '2px solid transparent' }}>
                <span style={{ fontSize: 15, flexShrink: 0 }}>{n.icon}</span>
                {!collapsed && n.label}
                {!collapsed && n.id === 'billing' && user?.plan !== 'free' && <Badge label={user?.plan || ''} color="purple" />}
              </button>
            ))}
          </nav>

          {/* User */}
          <div style={{ padding: '10px 8px', borderTop: `1px solid ${C.border}` }}>
            <button onClick={() => setCollapsed(!collapsed)} style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.border}`, borderRadius: 8, padding: '7px', cursor: 'pointer', color: C.muted, fontSize: 13, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{collapsed ? '›' : '‹'}</button>
            {!collapsed && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 8px' }}>
                {user?.avatar_url
                  ? <img src={user.avatar_url} style={{ width: 30, height: 30, borderRadius: '50%', border: `2px solid ${C.pink}44` }} alt="" />
                  : <div style={{ width: 30, height: 30, borderRadius: '50%', background: `linear-gradient(135deg, ${C.pink}, ${C.purple})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{user?.name?.[0]?.toUpperCase()}</div>}
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
                  <div style={{ fontSize: 10, color: planColor, fontWeight: 700, textTransform: 'capitalize' }}>{user?.plan} plan</div>
                </div>
                <button onClick={logout} title="Logout" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', fontSize: 14, padding: 4 }}>⏻</button>
              </div>
            )}
          </div>
        </div>

        {/* MAIN */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {/* Top bar */}
          <div style={{ padding: '16px 28px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, background: C.bg }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: '-0.4px' }}>
                {NAV.find(n => n.id === tab)?.icon} {NAV.find(n => n.id === tab)?.label}
              </h1>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {user?.plan === 'free' && <Btn size="sm" onClick={() => setBillingModal(true)} style={{ background: `linear-gradient(135deg, ${C.pink}, ${C.purple})`, border: 'none' }}>⚡ Upgrade</Btn>}
              {tab === 'automations' && <Btn size="sm" onClick={() => { setEditAuto(undefined); setAutoModal(true); }}>+ New Automation</Btn>}
              {tab === 'accounts' && <Btn size="sm" onClick={() => setAccModal(true)}>+ Connect Account</Btn>}
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, padding: '24px 28px' }}>

            {/* ── DASHBOARD ────────────────────────────────── */}
            {tab === 'dashboard' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
                  <StatCard icon="⚡" label="Active Automations" value={analytics?.activeAutomations ?? 0} sub="Running now" color={C.pink} />
                  <StatCard icon="📬" label="Total DMs Sent" value={(analytics?.totalDMsSent ?? 0).toLocaleString()} sub={`of ${(analytics?.planLimit ?? 100).toLocaleString()} limit`} color={C.purple} />
                  <StatCard icon="👥" label="Subscribers" value={analytics?.subscriberCount ?? 0} sub="Engaged users" color="#F77737" />
                  <StatCard icon="✅" label="Delivery Rate" value={`${analytics?.deliveryRate ?? 0}%`} sub="Successfully delivered" color="#22c55e" />
                </div>

                {analytics && analytics.timeline.some(t => t.sent > 0 || t.skipped > 0) ? (
                  <Card style={{ padding: 22, marginBottom: 20 }}>
                    <div style={{ fontWeight: 700, marginBottom: 16 }}>DM Activity — Last 14 Days</div>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={analytics.timeline}>
                        <defs>
                          <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.pink} stopOpacity={0.35} /><stop offset="100%" stopColor={C.pink} stopOpacity={0} /></linearGradient>
                          <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.purple} stopOpacity={0.2} /><stop offset="100%" stopColor={C.purple} stopOpacity={0} /></linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: C.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ background: '#1a1625', border: `1px solid ${C.border}`, borderRadius: 10, color: '#fff', fontSize: 12 }} />
                        <Area type="monotone" dataKey="sent" name="Sent" stroke={C.pink} fill="url(#g1)" strokeWidth={2.5} />
                        <Area type="monotone" dataKey="skipped" name="Skipped" stroke={C.purple} fill="url(#g2)" strokeWidth={1.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </Card>
                ) : (
                  <Card style={{ padding: 24, marginBottom: 20, textAlign: 'center' }}>
                    <div style={{ fontSize: 32, marginBottom: 10 }}>📊</div>
                    <div style={{ fontWeight: 600, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>No activity yet</div>
                    <div style={{ fontSize: 13, color: C.muted }}>Create an automation and use the Simulator to see data here.</div>
                  </Card>
                )}

                {accounts.length === 0 && (
                  <Card style={{ padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, background: 'rgba(225,48,108,0.06)', border: '1px solid rgba(225,48,108,0.2)' }}>
                    <div><div style={{ fontWeight: 700, marginBottom: 4 }}>📱 Connect your Instagram account</div><div style={{ fontSize: 13, color: C.muted }}>Required to start automating DMs.</div></div>
                    <Btn size="sm" onClick={() => { setTab('accounts'); setAccModal(true); }}>Connect Now</Btn>
                  </Card>
                )}
              </>
            )}

            {/* ── AUTOMATIONS ──────────────────────────────── */}
            {tab === 'automations' && (
              automations.length === 0 ? (
                <Empty icon="⚡" title="No automations yet" desc="Create your first keyword automation to start sending auto DMs." action={<Btn onClick={() => setAutoModal(true)}>Create First Automation</Btn>} />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {automations.map(a => (
                    <Card key={a.id} style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }} hover>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: 15 }}>{a.name}</span>
                          <StatusBadge status={a.status} />
                          <Badge label={a.trigger_type.replace('_', ' ')} color="blue" />
                          {a.is_autopilot && <Badge label="🤖 AI" color="purple" />}
                          {a.require_follow && <Badge label="🔒 Follow gate" color="yellow" />}
                        </div>
                        <div style={{ fontSize: 12, color: C.muted, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                          <span>🔑 {a.trigger_on_any_comment ? 'Any comment' : a.trigger_keywords.join(', ') || '—'}</span>
                          <span>📬 {a.dm_sent_count.toLocaleString()} sent</span>
                          {a.unique_users_only && <span>👤 Unique only</span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <Btn size="sm" variant="secondary" onClick={() => toggleAuto(a)}>{a.status === 'active' ? '⏸' : '▶'}</Btn>
                        <Btn size="sm" variant="secondary" onClick={() => { setEditAuto(a); setAutoModal(true); }}>✏ Edit</Btn>
                        <Btn size="sm" variant="danger" onClick={() => delAuto(a.id)}>🗑</Btn>
                      </div>
                    </Card>
                  ))}
                </div>
              )
            )}

            {/* ── ACCOUNTS ─────────────────────────────────── */}
            {tab === 'accounts' && (
              accounts.length === 0 ? (
                <Empty icon="📱" title="No accounts connected" desc="Connect your Instagram Creator or Business account to start." action={<Btn onClick={() => setAccModal(true)}>Connect Account</Btn>} />
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                  {accounts.map(a => (
                    <Card key={a.id} style={{ padding: 22 }} hover>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
                        <img src={a.avatar_url} alt="" style={{ width: 50, height: 50, borderRadius: '50%', border: `2px solid rgba(225,48,108,0.35)` }} onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${a.ig_username}&background=E1306C&color=fff`; }} />
                        <div><div style={{ fontWeight: 700, fontSize: 15 }}>@{a.ig_username}</div><div style={{ fontSize: 12, color: C.muted }}>{a.followers_count.toLocaleString()} followers · {a.account_type}</div></div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <StatusBadge status={a.is_active ? 'active' : 'paused'} />
                        <Btn size="sm" variant="danger" onClick={() => delAccount(a.id)}>Disconnect</Btn>
                      </div>
                    </Card>
                  ))}
                </div>
              )
            )}

            {/* ── LOGS ─────────────────────────────────────── */}
            {tab === 'logs' && (
              logs.length === 0 ? (
                <Empty icon="📬" title="No logs yet" desc="Use the Simulator to test automations and see logs appear here." />
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
                    <Btn size="sm" variant="danger" onClick={clearLogs}>Clear All Logs</Btn>
                  </div>
                  <Card style={{ overflow: 'hidden' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '120px 140px 90px 1fr 70px 90px', gap: 0, padding: '9px 16px', background: 'rgba(255,255,255,0.03)', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      <span>User</span><span>Automation</span><span>Trigger</span><span>Message</span><span>Follower</span><span>Status</span>
                    </div>
                    {logs.slice(0, 200).map((l, i) => (
                      <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '120px 140px 90px 1fr 70px 90px', gap: 0, padding: '11px 16px', borderTop: `1px solid ${C.border}`, alignItems: 'center', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                        <span style={{ fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>@{l.recipient_username}</span>
                        <span style={{ fontSize: 11, color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.automation_name || '—'}</span>
                        <span><Badge label={l.trigger_type.replace('_', ' ')} color="blue" /></span>
                        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8 }} title={l.message_sent}>{l.message_sent === '—' ? (l.error_message || '—') : l.message_sent}</span>
                        <span style={{ fontSize: 11, color: l.was_follower ? '#4ade80' : '#f87171' }}>{l.was_follower ? '✓' : '✗'}</span>
                        <StatusBadge status={l.status} />
                      </div>
                    ))}
                  </Card>
                </>
              )
            )}

            {/* ── SUBSCRIBERS ──────────────────────────────── */}
            {tab === 'subscribers' && (
              subscribers.length === 0 ? (
                <Empty icon="👥" title="No subscribers yet" desc="When users interact with your automations, they appear here." />
              ) : (
                <Card style={{ overflow: 'hidden' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '160px 80px 90px 120px 1fr 80px', padding: '9px 16px', background: 'rgba(255,255,255,0.03)', fontSize: 10, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    <span>Username</span><span>Follower</span><span>Interactions</span><span>Last Seen</span><span>Tags</span><span>Action</span>
                  </div>
                  {subscribers.map((s, i) => (
                    <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '160px 80px 90px 120px 1fr 80px', padding: '10px 16px', borderTop: `1px solid ${C.border}`, alignItems: 'center', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)', opacity: s.opted_out ? 0.4 : 1 }}>
                      <span style={{ fontWeight: 600 }}>@{s.subscriber_username}</span>
                      <span style={{ color: s.is_follower ? '#4ade80' : '#f87171', fontSize: 12, fontWeight: 600 }}>{s.is_follower ? '✓ Yes' : '✗ No'}</span>
                      <span>{s.interaction_count}×</span>
                      <span style={{ fontSize: 11, color: C.muted }}>{new Date(s.last_interaction_at).toLocaleDateString()}</span>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {s.opted_out && <Badge label="Opted out" color="red" />}
                        {s.tags.map(t => <Badge key={t} label={t} color="purple" />)}
                      </div>
                      {!s.opted_out && <Btn size="xs" variant="ghost" onClick={() => optOut(s.id)}>Opt out</Btn>}
                    </div>
                  ))}
                </Card>
              )
            )}

            {/* ── SIMULATOR ────────────────────────────────── */}
            {tab === 'simulator' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 860 }}>
                <Card style={{ padding: 22 }}>
                  <div style={{ fontWeight: 700, marginBottom: 16 }}>Simulate Instagram Event</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Input label="Username" value={simState.username} onChange={v => setSim({ ...simState, username: v })} placeholder="test_user123" />
                    <Select label="Trigger Type" value={simState.trigger} onChange={v => setSim({ ...simState, trigger: v })} options={[
                      { value: 'comment', label: '💬 Comment Keyword' },
                      { value: 'dm_keyword', label: '📩 DM Keyword' },
                      { value: 'story_mention', label: '📸 Story Mention' },
                    ]} />
                    <Input label="Comment / Message Text" value={simState.text} onChange={v => setSim({ ...simState, text: v })} placeholder="Type a keyword like RECIPE" />
                    <Toggle checked={simState.isFollower} onChange={v => setSim({ ...simState, isFollower: v })} label="Simulate as follower" />
                    <Btn onClick={runSim} disabled={simLoading || automations.length === 0} full style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}>
                      {simLoading ? <><Spinner size={14} />Running...</> : '▶ Run Simulation'}
                    </Btn>
                    {automations.length === 0 && <div style={{ fontSize: 11, color: C.muted, textAlign: 'center' }}>Create an automation first.</div>}
                  </div>
                </Card>

                <Card style={{ padding: 22 }}>
                  <div style={{ fontWeight: 700, marginBottom: 16 }}>Result</div>
                  {!simResult && !simLoading && (
                    <div style={{ textAlign: 'center', padding: '48px 0', color: C.muted }}>
                      <div style={{ fontSize: 36, marginBottom: 10 }}>🔬</div>
                      <div style={{ fontSize: 13 }}>Run a simulation to see results.</div>
                    </div>
                  )}
                  {simLoading && <div style={{ textAlign: 'center', padding: '48px 0', color: C.muted }}><Spinner size={32} /><div style={{ marginTop: 12 }}>Processing...</div></div>}
                  {simResult && !simLoading && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontWeight: 700, fontSize: 18, color: simResult.error ? '#f87171' : simResult.success ? '#4ade80' : '#fbbf24' }}>
                        {simResult.error ? `❌ Error` : simResult.success ? '✅ DM Sent!' : simResult.skipped ? '⏭ Skipped' : '❌ Failed'}
                      </div>
                      {simResult.error && <div style={{ fontSize: 13, color: '#fca5a5' }}>{simResult.error}</div>}
                      {simResult.log?.message_sent && simResult.log.message_sent !== '—' && (
                        <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 14 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Message Sent</div>
                          <div style={{ fontSize: 13, lineHeight: 1.5 }}>{simResult.log.message_sent}</div>
                        </div>
                      )}
                      {simResult.trace && (
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>Trace Log</div>
                          <div style={{ background: 'rgba(0,0,0,0.35)', borderRadius: 8, padding: 12, maxHeight: 180, overflowY: 'auto' }}>
                            {simResult.trace.map((t: string, i: number) => <div key={i} style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace', marginBottom: 3 }}>{t}</div>)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* ── BILLING ──────────────────────────────────── */}
            {tab === 'billing' && (
              <div style={{ maxWidth: 700 }}>
                <Card style={{ padding: 24, marginBottom: 16 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>Current Plan</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ width: 52, height: 52, borderRadius: 12, background: `${planColor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>💳</div>
                    <div>
                      <div style={{ fontSize: 22, fontWeight: 900, textTransform: 'capitalize', color: planColor }}>{user?.plan} Plan</div>
                      <div style={{ fontSize: 13, color: C.muted }}>
                        {analytics?.totalDMsSent ?? 0} of {analytics?.planLimit ?? 100} DMs used this month
                        {user?.plan_expires_at && <> · Renews {new Date(user.plan_expires_at).toLocaleDateString()}</>}
                      </div>
                    </div>
                    {user?.plan === 'free' && <Btn onClick={() => setBillingModal(true)} style={{ marginLeft: 'auto' }}>⚡ Upgrade Now</Btn>}
                  </div>
                  {/* Usage bar */}
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.muted, marginBottom: 6 }}>
                      <span>DM Usage</span>
                      <span>{analytics?.totalDMsSent ?? 0} / {analytics?.planLimit ?? 100}</span>
                    </div>
                    <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min(((analytics?.totalDMsSent ?? 0) / (analytics?.planLimit ?? 100)) * 100, 100)}%`, background: `linear-gradient(to right, ${C.pink}, ${C.purple})`, borderRadius: 3, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                </Card>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  {[
                    { id: 'pro', name: 'Pro', price: '₹2,900/mo', features: ['5,000 DMs/month', 'Unlimited automations', 'AI Autopilot', 'Priority support'], color: C.pink },
                    { id: 'enterprise', name: 'Enterprise', price: '₹9,900/mo', features: ['Unlimited DMs', 'Multiple accounts', 'API access', 'Dedicated support'], color: C.purple },
                  ].map(p => (
                    <Card key={p.id} style={{ padding: 20 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{p.name}</div>
                      <div style={{ fontSize: 20, fontWeight: 900, color: p.color, marginBottom: 14 }}>{p.price}</div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 16px' }}>
                        {p.features.map((f, i) => <li key={i} style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 6, display: 'flex', gap: 7, alignItems: 'center' }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>{f}</li>)}
                      </ul>
                      {user?.plan !== p.id && <Btn full size="sm" onClick={() => setBillingModal(true)}>Upgrade to {p.name}</Btn>}
                      {user?.plan === p.id && <div style={{ textAlign: 'center', fontSize: 12, color: '#4ade80', fontWeight: 600 }}>✓ Current Plan</div>}
                    </Card>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, background: '#1a1625', border: `1px solid ${C.border}`, borderRadius: 12, padding: '12px 18px', fontSize: 14, fontWeight: 500, zIndex: 999, boxShadow: '0 8px 24px rgba(0,0,0,0.4)', animation: 'toastIn 0.25s ease-out', fontFamily: 'Inter, sans-serif', color: '#fff' }}>{toast}</div>
      )}

      {/* Modals */}
      {autoModal && (
        <Modal title={editAuto ? 'Edit Automation' : 'New Automation'} onClose={() => { setAutoModal(false); setEditAuto(undefined); }}>
          <AutoForm initial={editAuto} accounts={accounts} onSave={saveAuto} onClose={() => { setAutoModal(false); setEditAuto(undefined); }} />
        </Modal>
      )}

      {accModal && (
        <Modal title="Connect Instagram Account" onClose={() => setAccModal(false)} width={420}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'rgba(225,48,108,0.08)', border: '1px solid rgba(225,48,108,0.2)', borderRadius: 10, padding: 12, fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 1.5 }}>
              💡 In production with Meta approval, this opens Instagram OAuth. For testing, enter your account details below.
            </div>
            <Input label="Instagram Username *" value={accForm.ig_username} onChange={v => setAccForm({ ...accForm, ig_username: v })} placeholder="@yourusername" />
            <Input label="Followers Count" value={accForm.followers_count} onChange={v => setAccForm({ ...accForm, followers_count: v })} placeholder="5000" type="number" />
            <Select label="Account Type" value={accForm.account_type} onChange={v => setAccForm({ ...accForm, account_type: v })} options={[{ value: 'creator', label: 'Creator' }, { value: 'business', label: 'Business' }, { value: 'personal', label: 'Personal' }]} />
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <Btn variant="secondary" onClick={() => setAccModal(false)}>Cancel</Btn>
              <Btn full onClick={connectAcc}>📱 Connect Account</Btn>
            </div>
          </div>
        </Modal>
      )}

      {billingModal && <BillingModal onClose={() => setBillingModal(false)} onSuccess={() => { refreshUser(); showToast('🎉 Plan upgraded successfully!'); load(); }} />}
    </>
  );
}
