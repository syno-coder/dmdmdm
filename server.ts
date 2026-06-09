import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createServer as createVite } from 'vite';
import { db } from './serverDb.js';
import type { AppUser, Automation, DMLog, Subscriber, TriggerType } from './src/types/index.js';

// ── Constants ────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '3000');
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;
const JWT_SECRET = process.env.JWT_SECRET || 'CHANGE_THIS_IN_PRODUCTION_AZEEL_2024_SECRET';
const IS_PROD = process.env.NODE_ENV === 'production';

const PLAN_LIMITS: Record<string, number> = { free: 100, pro: 5000, enterprise: 999999 };

// ── Auth helpers ─────────────────────────────────────────────
function sign(id: string, email: string) {
  return (jwt as any).sign({ sub: id, email }, JWT_SECRET, { expiresIn: '30d' });
}

function verifyToken(token: string): { sub: string; email: string } | null {
  try { return (jwt as any).verify(token, JWT_SECRET) as any; }
  catch { return null; }
}

function auth(req: any, res: any, next: any) {
  const t = req.cookies?.azeel_token || req.headers.authorization?.replace('Bearer ', '');
  if (!t) return res.status(401).json({ error: 'Not authenticated' });
  const p = verifyToken(t);
  if (!p) return res.status(401).json({ error: 'Invalid or expired token' });
  req.uid = p.sub;
  req.userEmail = p.email;
  next();
}

function setCookie(res: any, token: string) {
  res.cookie('azeel_token', token, {
    httpOnly: true, secure: IS_PROD, sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

async function getGoogleUser(code: string, redirectUri: string) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, redirect_uri: redirectUri, grant_type: 'authorization_code',
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  });
  const tk: any = await r.json();
  if (!tk.access_token) throw new Error('Google token exchange failed');
  const ur = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tk.access_token}` },
  });
  return ur.json() as Promise<{ id: string; email: string; name: string; picture: string }>;
}

// ── AI ───────────────────────────────────────────────────────
async function geminiReply(comment: string, prompt: string, username: string): Promise<string> {
  if (!process.env.GEMINI_API_KEY) return mockReply(comment);
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const r = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `Instagram user @${username} commented: "${comment}". ${prompt || 'Write a short, friendly brand DM response. Return ONLY the message text.'}`,
    });
    return r.text?.trim() || mockReply(comment);
  } catch { return mockReply(comment); }
}

function mockReply(t: string): string {
  const l = t.toLowerCase();
  if (l.includes('recipe') || l.includes('ebook')) return `Hey! 🎉 Thanks for your interest! Your free guide is on the way — check your DMs! 📩`;
  if (l.includes('price') || l.includes('cost')) return `Hi! 💬 I'd love to share pricing details. Here's everything you need to know!`;
  if (l.includes('discount') || l.includes('promo')) return `🎁 You're in luck! Use code WELCOME20 for 20% off. Valid today only!`;
  if (l.includes('link') || l.includes('info')) return `👋 Hey! I've sent you the link — check your DMs! Let me know if you have any questions.`;
  return `Hi there! 👋 Thanks for engaging! I sent you something special — check your DMs! ✨`;
}

function kwMatch(text: string, kw: string, type: string): boolean {
  const t = text.toLowerCase().trim(), k = kw.toLowerCase().trim();
  if (type === 'exact') return t === k;
  if (type === 'starts_with') return t.startsWith(k);
  return t.includes(k);
}

// ── Workflow ─────────────────────────────────────────────────
interface WFInput { username: string; userId: string; text: string; trigger: TriggerType; isFollower?: boolean; }

async function runWorkflow(ownerId: string, input: WFInput) {
  const { username, userId, text, trigger, isFollower: isFol } = input;
  const isFollower = isFol !== undefined ? isFol : Math.random() > 0.35;
  const trace: string[] = [`📥 @${username} | ${trigger} | "${text}" | follower=${isFollower}`];

  const automations = db.automations(ownerId);
  let matched: Automation | null = null;

  for (const a of automations) {
    if (a.status !== 'active' || a.trigger_type !== trigger) continue;
    let hit = a.trigger_on_any_comment && trigger === 'comment';
    if (!hit) {
      for (const kw of a.trigger_keywords) {
        if (kwMatch(text, kw, a.keyword_match_type)) { hit = true; trace.push(`✅ keyword "${kw}" matched in "${a.name}"`); break; }
      }
    } else { trace.push(`✅ any-comment trigger matched "${a.name}"`); }
    if (hit) { matched = a; break; }
  }

  const logs = db.logs(ownerId);
  const subs = db.subscribers(ownerId);

  if (!matched) {
    trace.push('❌ no automation matched');
    const l: DMLog = { id: `log_${Date.now()}`, recipient_ig_id: userId, recipient_username: username, trigger_type: trigger, trigger_comment: text, message_sent: '—', was_follower: isFollower, status: 'skipped', error_message: 'No keyword match', sent_at: new Date().toISOString() };
    logs.unshift(l); db.saveLogs(ownerId, logs);
    return { success: false, skipped: true, trace, log: l };
  }

  // Unique user check
  if (matched.unique_users_only) {
    const already = logs.some(l => l.recipient_ig_id === userId && l.automation_id === matched!.id && l.status === 'sent');
    if (already) {
      trace.push('⏭ unique-user: already DMed this user');
      const l: DMLog = { id: `log_${Date.now()}`, automation_id: matched.id, automation_name: matched.name, recipient_ig_id: userId, recipient_username: username, trigger_type: trigger, message_sent: '—', was_follower: isFollower, status: 'skipped', error_message: 'Already DMed', sent_at: new Date().toISOString() };
      logs.unshift(l); db.saveLogs(ownerId, logs);
      return { success: false, skipped: true, trace, log: l };
    }
  }

  let msg = matched.dm_message;
  let status: 'sent' | 'skipped' | 'failed' = 'sent';
  let errMsg: string | undefined;

  // Follow gate
  if (matched.require_follow && !isFollower) {
    if (matched.not_follower_action === 'skip') {
      status = 'skipped'; errMsg = 'User not following'; msg = '—';
      trace.push('🔒 skipped: not a follower');
    } else {
      msg = matched.not_follower_message || 'Follow us first to unlock this! 💙';
      trace.push('📬 sending follow-gate message');
    }
  } else if (isFollower) { trace.push('✅ follower check passed'); }

  // AI autopilot
  if (status === 'sent' && matched.is_autopilot) {
    msg = await geminiReply(text, matched.autopilot_prompt, username);
    trace.push('🤖 AI reply generated');
  }

  // Plan limit check
  const owner = db.userById(ownerId);
  const limit = PLAN_LIMITS[owner?.plan || 'free'];
  const monthSent = logs.filter(l => l.status === 'sent' && l.sent_at > new Date(new Date().setDate(1)).toISOString()).length;
  if (status === 'sent' && monthSent >= limit) {
    status = 'failed'; errMsg = 'Monthly DM limit reached'; msg = '—';
    trace.push(`❌ plan limit: ${monthSent}/${limit}`);
  }

  // Update automation counter
  if (status === 'sent') { matched.dm_sent_count++; matched.daily_sent_count++; }
  db.saveAutomations(ownerId, automations);

  // Upsert subscriber
  const si = subs.findIndex(s => s.subscriber_ig_id === userId);
  if (si !== -1) { subs[si].last_interaction_at = new Date().toISOString(); subs[si].interaction_count++; subs[si].is_follower = isFollower; }
  else { subs.push({ id: `sub_${Date.now()}`, subscriber_ig_id: userId, subscriber_username: username, is_follower: isFollower, first_interaction_at: new Date().toISOString(), last_interaction_at: new Date().toISOString(), interaction_count: 1, tags: [], opted_out: false }); }
  db.saveSubscribers(ownerId, subs);

  const log: DMLog = { id: `log_${Date.now()}`, automation_id: matched.id, automation_name: matched.name, recipient_ig_id: userId, recipient_username: username, trigger_type: trigger, trigger_comment: trigger === 'comment' ? text : undefined, message_sent: msg, was_follower: isFollower, status, error_message: errMsg, sent_at: new Date().toISOString() };
  logs.unshift(log); db.saveLogs(ownerId, logs);

  trace.push(`📬 final: ${status.toUpperCase()}`);
  return { success: status === 'sent', skipped: status === 'skipped', failed: status === 'failed', trace, log };
}

// ── Server ───────────────────────────────────────────────────
async function startServer() {
  const app = express();

  // Security
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: IS_PROD ? process.env.APP_URL : true, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Rate limiting
  const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false });
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many auth attempts, try again in 15 minutes.' } });
  app.use('/api/', limiter);
  app.use('/api/auth/', authLimiter);

  // ── AUTH ─────────────────────────────────────────────────
  app.post('/api/auth/register', async (req, res) => {
    const { email, name, password } = req.body;
    if (!email || !name || !password) return res.status(400).json({ error: 'All fields required' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Invalid email' });
    if (db.userByEmail(email)) return res.status(409).json({ error: 'Email already registered' });

    const user: AppUser = {
      id: `u_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      email: email.toLowerCase().trim(),
      name: name.trim(),
      password_hash: await bcrypt.hash(password, 12),
      plan: 'free',
      created_at: new Date().toISOString(),
    };
    db.saveUser(user);
    const token = sign(user.id, user.email);
    setCookie(res, token);
    res.json({ token, user: safeUser(user) });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const user = db.userByEmail(email);
    if (!user || !user.password_hash) return res.status(401).json({ error: 'Invalid credentials' });
    if (!await bcrypt.compare(password, user.password_hash)) return res.status(401).json({ error: 'Invalid credentials' });
    const token = sign(user.id, user.email);
    setCookie(res, token);
    res.json({ token, user: safeUser(user) });
  });

  app.get('/auth/google', (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID) return res.redirect('/?error=google_not_configured');
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: `${APP_URL}/auth/google/callback`,
      response_type: 'code', scope: 'openid email profile',
      access_type: 'offline', prompt: 'select_account',
      state: crypto.randomBytes(16).toString('hex'),
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  });

  app.get('/auth/google/callback', async (req, res) => {
    const { code, error } = req.query as any;
    if (error || !code) return res.redirect('/?error=google_auth_failed');
    try {
      const g = await getGoogleUser(code, `${APP_URL}/auth/google/callback`);
      let user = db.userByEmail(g.email);
      if (!user) {
        user = { id: `u_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`, email: g.email, name: g.name, google_id: g.id, avatar_url: g.picture, plan: 'free', created_at: new Date().toISOString() };
        db.saveUser(user);
      } else if (!user.google_id) {
        user.google_id = g.id; user.avatar_url = g.picture; db.saveUser(user);
      }
      const token = sign(user.id, user.email);
      setCookie(res, token);
      res.redirect(`/dashboard?auth=google`);
    } catch (e) {
      console.error('Google OAuth error:', e);
      res.redirect('/?error=google_auth_failed');
    }
  });

  app.get('/api/auth/me', auth, (req: any, res) => {
    const user = db.userById(req.uid);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ ...safeUser(user), planLimit: PLAN_LIMITS[user.plan] });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('azeel_token'); res.json({ ok: true });
  });

  function safeUser(u: AppUser) {
    return { id: u.id, email: u.email, name: u.name, plan: u.plan, avatar_url: u.avatar_url, plan_expires_at: u.plan_expires_at, created_at: u.created_at };
  }

  // ── RAZORPAY ───────────────────────────────────────────────
  app.post('/api/billing/create-order', auth, async (req: any, res) => {
    const { plan } = req.body;
    const prices: Record<string, number> = { pro: 2900, enterprise: 9900 }; // in INR paise (*100)
    const amount = prices[plan];
    if (!amount) return res.status(400).json({ error: 'Invalid plan' });
    if (!process.env.RAZORPAY_KEY_ID) return res.status(503).json({ error: 'Payment not configured' });

    try {
      const auth64 = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth64}` },
        body: JSON.stringify({ amount: amount * 100, currency: 'INR', receipt: `azeel_${req.uid}_${Date.now()}` }),
      });
      const order: any = await r.json();
      if (order.error) throw new Error(order.error.description);
      res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
    } catch (e: any) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/billing/verify-payment', auth, async (req: any, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '').update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expected !== razorpay_signature) return res.status(400).json({ error: 'Payment verification failed' });

    const user = db.userById(req.uid);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.plan = plan;
    user.plan_expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    db.saveUser(user);
    res.json({ ok: true, plan });
  });

  // ── ACCOUNTS ──────────────────────────────────────────────
  app.get('/api/accounts', auth, (req: any, res) => res.json(db.accounts(req.uid)));

  app.post('/api/accounts/connect', auth, (req: any, res) => {
    const { ig_username, followers_count, account_type } = req.body;
    if (!ig_username?.trim()) return res.status(400).json({ error: 'Username required' });
    const accs = db.accounts(req.uid);
    const clean = ig_username.replace(/@/g, '').trim().toLowerCase();
    if (accs.find(a => a.ig_username === clean)) return res.status(409).json({ error: 'Account already connected' });
    const acc = { id: `acc_${Date.now()}`, ig_user_id: `${Date.now()}`, ig_username: clean, followers_count: +followers_count || 0, avatar_url: `https://ui-avatars.com/api/?name=${clean}&background=E1306C&color=fff&size=128&bold=true`, is_active: true, connected_at: new Date().toISOString(), account_type: account_type || 'creator' };
    accs.push(acc as any); db.saveAccounts(req.uid, accs as any);
    res.status(201).json(acc);
  });

  app.delete('/api/accounts/:id', auth, (req: any, res) => {
    db.saveAccounts(req.uid, db.accounts(req.uid).filter(a => a.id !== req.params.id));
    res.json({ ok: true });
  });

  // ── AUTOMATIONS ───────────────────────────────────────────
  app.get('/api/automations', auth, (req: any, res) => res.json(db.automations(req.uid)));

  app.post('/api/automations', auth, (req: any, res) => {
    const d = req.body;
    if (!d.name?.trim()) return res.status(400).json({ error: 'Name required' });
    if (!d.dm_message?.trim() && !d.is_autopilot) return res.status(400).json({ error: 'DM message required' });

    const autos = db.automations(req.uid);

    if (d.id) {
      const i = autos.findIndex(a => a.id === d.id);
      if (i !== -1) {
        autos[i] = { ...autos[i], ...d, updated_at: new Date().toISOString() };
        db.saveAutomations(req.uid, autos);
        return res.json(autos[i]);
      }
    }

    const accs = db.accounts(req.uid);
    const auto: Automation = {
      id: `auto_${Date.now()}`,
      ig_account_id: d.ig_account_id || accs[0]?.id || '',
      name: d.name.trim(),
      status: d.status || 'active',
      trigger_type: d.trigger_type || 'comment',
      trigger_source: d.trigger_source || 'any_post',
      post_id: d.post_id || '',
      trigger_keywords: (d.trigger_keywords || []).filter(Boolean),
      keyword_match_type: d.keyword_match_type || 'contains',
      trigger_on_any_comment: !!d.trigger_on_any_comment,
      require_follow: !!d.require_follow,
      not_follower_action: d.not_follower_action || 'send_follow_message',
      not_follower_message: d.not_follower_message || 'Hey! Follow us first to unlock this exclusive content 💙',
      dm_message: d.dm_message || '',
      dm_buttons: d.dm_buttons || [],
      auto_reply_comment: !!d.auto_reply_comment,
      comment_reply_text: d.comment_reply_text || '',
      hide_trigger_comment: !!d.hide_trigger_comment,
      unique_users_only: d.unique_users_only !== false,
      cooldown_hours: +d.cooldown_hours || 0,
      dm_sent_count: 0,
      daily_sent_count: 0,
      last_sent_date: '',
      is_autopilot: !!d.is_autopilot,
      autopilot_prompt: d.autopilot_prompt || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    autos.push(auto);
    db.saveAutomations(req.uid, autos);
    res.status(201).json(auto);
  });

  app.patch('/api/automations/:id/status', auth, (req: any, res) => {
    const autos = db.automations(req.uid);
    const i = autos.findIndex(a => a.id === req.params.id);
    if (i === -1) return res.status(404).json({ error: 'Not found' });
    autos[i].status = req.body.status;
    autos[i].updated_at = new Date().toISOString();
    db.saveAutomations(req.uid, autos);
    res.json(autos[i]);
  });

  app.delete('/api/automations/:id', auth, (req: any, res) => {
    db.saveAutomations(req.uid, db.automations(req.uid).filter(a => a.id !== req.params.id));
    res.json({ ok: true });
  });

  // ── LOGS ──────────────────────────────────────────────────
  app.get('/api/logs', auth, (req: any, res) => {
    const limit = Math.min(+((req.query.limit as string) || 200), 500);
    res.json(db.logs(req.uid).slice(0, limit));
  });
  app.delete('/api/logs', auth, (req: any, res) => { db.saveLogs(req.uid, []); res.json({ ok: true }); });

  // ── SUBSCRIBERS ───────────────────────────────────────────
  app.get('/api/subscribers', auth, (req: any, res) => res.json(db.subscribers(req.uid)));
  app.patch('/api/subscribers/:id/opt-out', auth, (req: any, res) => {
    const subs = db.subscribers(req.uid);
    const i = subs.findIndex(s => s.id === req.params.id);
    if (i !== -1) { subs[i].opted_out = true; db.saveSubscribers(req.uid, subs); }
    res.json({ ok: true });
  });

  // ── ANALYTICS ─────────────────────────────────────────────
  app.get('/api/analytics', auth, (req: any, res) => {
    const autos = db.automations(req.uid);
    const logs = db.logs(req.uid);
    const subs = db.subscribers(req.uid);
    const user = db.userById(req.uid)!;
    const sent = logs.filter(l => l.status === 'sent').length;
    const total = logs.length;
    const followers = subs.filter(s => s.is_follower).length;
    const timeline = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (13 - i));
      const ds = d.toISOString().split('T')[0];
      const day = logs.filter(l => l.sent_at.startsWith(ds));
      return { date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }), sent: day.filter(l => l.status === 'sent').length, skipped: day.filter(l => l.status === 'skipped').length };
    });
    res.json({ activeAutomations: autos.filter(a => a.status === 'active').length, totalDMsSent: sent, planLimit: PLAN_LIMITS[user.plan], subscriberCount: subs.length, deliveryRate: total > 0 ? Math.round((sent / total) * 100) : 0, followersGained: followers, timeline });
  });

  // ── SIMULATOR ─────────────────────────────────────────────
  app.post('/api/simulate', auth, async (req: any, res) => {
    const { username, trigger, text, isFollower } = req.body;
    if (!username || !trigger) return res.status(400).json({ error: 'username and trigger required' });
    const result = await runWorkflow(req.uid, { username: username.replace(/@/g, '').trim(), userId: `sim_${Date.now()}`, text: text || '', trigger, isFollower });
    res.json(result);
  });

  // ── META WEBHOOK ──────────────────────────────────────────
  app.get('/api/webhooks/instagram', (req, res) => {
    if (req.query.ping === 'true') return res.json({ status: 'ok' });
    const VERIFY = process.env.META_WEBHOOK_VERIFY_TOKEN || 'AZEEL_VERIFY_2024';
    if (req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === VERIFY) {
      console.log('✅ Webhook verified by Meta');
      return res.status(200).send(req.query['hub.challenge']);
    }
    res.status(403).send('Forbidden');
  });

  app.post('/api/webhooks/instagram', (req, res) => {
    const body = req.body;
    if (body.object === 'instagram') {
      // In production: look up account owner by ig_user_id and call runWorkflow
      console.log('📥 Webhook event:', JSON.stringify(body).slice(0, 200));
    }
    res.status(200).send('EVENT_RECEIVED');
  });

  // ── STATIC / SPA ──────────────────────────────────────────
  if (IS_PROD) {
    const dist = path.join(process.cwd(), 'dist');
    app.use(express.static(dist));
    app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const vite = await createVite({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Azeel DM → http://localhost:${PORT}`);
    console.log(`   Google OAuth : ${process.env.GOOGLE_CLIENT_ID ? '✅' : '⚠️  Set GOOGLE_CLIENT_ID'}`);
    console.log(`   Gemini AI    : ${process.env.GEMINI_API_KEY ? '✅' : '⚠️  Set GEMINI_API_KEY'}`);
    console.log(`   Razorpay     : ${process.env.RAZORPAY_KEY_ID ? '✅' : '⚠️  Set RAZORPAY_KEY_ID'}\n`);
  });
}

startServer().catch(console.error);
