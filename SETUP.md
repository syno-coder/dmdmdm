# 🚀 Azeel DM — Complete Setup Guide
### Instagram Comment-to-DM Automation | ManyChat Alternative

---

## ⚡ Quick Start (Local in 5 minutes)

```bash
# 1. Clone your repo
git clone https://github.com/YOUR_USERNAME/azeel.git
cd azeel

# 2. Install all dependencies
npm install

# 3. Create your env file (copy the template)
cp .env.example .env.local

# 4. Open .env.local and add at minimum:
#    JWT_SECRET=any_long_random_string_here
#    (other keys optional for basic testing)

# 5. Run the app
npm run dev
```

Open **http://localhost:3000** — you'll see the landing page.  
Register an account → Dashboard is live. ✅

---

## 📋 All Files & Their Locations

```
azeel/
├── server.ts              ← Express backend (auth, API, webhooks, billing)
├── serverDb.ts            ← Per-user JSON file storage
├── package.json           ← All dependencies
├── tsconfig.json          ← TypeScript config
├── vite.config.ts     ₹    ← Vite (frontend bundler) config
├── index.html             ← HTML entry point
├── .env.example           ← Copy to .env.local and fill in
├── .gitignore             ← Keeps secrets/db out of GitHub
├── SETUP.md               ← This file
├── src/
│   ├── main.tsx           ← React entry point
│   ├── App.tsx            ← Root: shows landing or dashboard
│   ├── auth/
│   │   └── AuthContext.tsx    ← Login/logout state management
│   ├── hooks/
│   │   └── useApi.ts          ← API fetch helper
│   ├── components/
│   │   └── ui.tsx             ← Reusable UI (Button, Card, Modal, etc.)
│   ├── pages/
│   │   ├── LandingPage.tsx    ← Animated public homepage
│   │   ├── AuthModal.tsx      ← Login/register modal (Google + email)
│   │   └── Dashboard.tsx      ← Full dashboard (all features)
│   └── types/
│       └── index.ts           ← TypeScript type definitions
└── .github/
    └── workflows/
        └── deploy.yml         ← Auto-deploy to Railway on git push
```

---

## 🔑 Getting All API Keys

### 1. Gemini AI Key — FREE (2 minutes)
1. Go to https://aistudio.google.com/app/apikey
2. Click **Create API Key**
3. Copy it → `GEMINI_API_KEY` in `.env.local`

### 2. Google Login OAuth (10 minutes)
1. Go to https://console.cloud.google.com
2. **Create Project** → Name: "Azeel DM"
3. Go to **APIs & Services → OAuth consent screen**
   - User Type: External
   - App name: Azeel DM
   - Add your email as test user
4. Go to **Credentials → Create Credentials → OAuth 2.0 Client ID**
5. Application type: **Web application**
6. **Authorized redirect URIs** — add BOTH:
   - `http://localhost:3000/auth/google/callback`
   - `https://YOUR-RAILWAY-URL.railway.app/auth/google/callback` (add after deploy)
7. Copy **Client ID** → `GOOGLE_CLIENT_ID`
8. Copy **Client Secret** → `GOOGLE_CLIENT_SECRET`

### 3. Razorpay (15 minutes — for payments)
1. Go to https://dashboard.razorpay.com → Sign up
2. Complete KYC (required for live payments)
3. Go to **Settings → API Keys → Generate Key**
4. Copy **Key ID** → `RAZORPAY_KEY_ID`
5. Copy **Key Secret** → `RAZORPAY_KEY_SECRET`
> For testing: use Razorpay test mode keys (no real money)

### 4. Meta/Instagram Webhook (30 minutes — for real Instagram DMs)
> **Note:** The app fully works without this for testing. Meta is only needed when you want REAL Instagram comments to trigger DMs.

1. Go to https://developers.facebook.com/apps
2. **Create App → Business** → Name: "Azeel DM"
3. Copy **App ID** → `META_APP_ID`
4. Copy **App Secret** → `META_APP_SECRET`
5. Add **Instagram** product → complete setup wizard
6. Go to **Webhooks → Add Subscription → Instagram**
7. Callback URL: `https://YOUR-RAILWAY-URL.railway.app/api/webhooks/instagram`
8. Verify Token: same value as `META_WEBHOOK_VERIFY_TOKEN` in `.env.local`
9. Subscribe to: `comments`, `messages`

---

## 🚀 Deploy to Railway (Free Hosting)

Railway is the best free host for this app because it runs Express persistently (unlike Vercel which is serverless).

```bash
# Install Railway CLI (Mac M2)
brew install railway

# OR with npm
npm install -g @railway/cli

# Login to Railway
railway login

# In your project folder:
railway init
# → Create new project → Name it "azeel-dm"

# Set all environment variables
railway variables set GEMINI_API_KEY=xxx
railway variables set GOOGLE_CLIENT_ID=xxx
railway variables set GOOGLE_CLIENT_SECRET=xxx
railway variables set JWT_SECRET=your_long_random_secret_here_min_32_chars
railway variables set META_APP_ID=xxx
railway variables set META_APP_SECRET=xxx
railway variables set META_WEBHOOK_VERIFY_TOKEN=AZEEL_VERIFY_2024
railway variables set RAZORPAY_KEY_ID=xxx
railway variables set RAZORPAY_KEY_SECRET=xxx
railway variables set NODE_ENV=production
railway variables set PORT=3000

# Deploy
railway up

# Get your URL
railway status
# → Something like: https://azeel-dm-production.railway.app

# Set APP_URL to your Railway URL
railway variables set APP_URL=https://azeel-dm-production.railway.app
```

**After Railway deploy:**
- Go back to Google Console → Add your Railway URL to redirect URIs
- Go back to Meta Webhooks → Update callback URL

---

## 🔐 GitHub Secrets for Auto-Deploy

Go to: **GitHub repo → Settings → Secrets and Variables → Actions → New repository secret**

Add ALL of these:

| Secret Name | Value |
|-------------|-------|
| `RAILWAY_TOKEN` | Railway dashboard → Account → Tokens → Create Token |
| `GEMINI_API_KEY` | Your Gemini API key |
| `GOOGLE_CLIENT_ID` | Your Google Client ID |
| `GOOGLE_CLIENT_SECRET` | Your Google Client Secret |
| `JWT_SECRET` | Your long random JWT secret |
| `META_APP_ID` | Your Meta App ID |
| `META_APP_SECRET` | Your Meta App Secret |
| `META_WEBHOOK_VERIFY_TOKEN` | `AZEEL_VERIFY_2024` |
| `RAZORPAY_KEY_ID` | Your Razorpay Key ID |
| `RAZORPAY_KEY_SECRET` | Your Razorpay Key Secret |

Now every `git push main` → auto deploys to Railway. ✅

---

## ✅ Feature Testing Checklist

Test each feature in order:

### Auth
- [ ] Visit `http://localhost:3000` → See animated landing page
- [ ] Click "Get Started Free" → Auth modal opens
- [ ] Register with email + password → Goes to dashboard
- [ ] Log out → Log back in with email/password ✓
- [ ] Click "Continue with Google" → Google OAuth flow works

### Dashboard
- [ ] Stats cards show (all zeros is fine)
- [ ] DM chart area shows

### Accounts
- [ ] Go to Accounts tab → Click "Connect Account"
- [ ] Enter `@testaccount`, followers: `5000`, type: Creator
- [ ] Account appears in list ✓

### Automations
- [ ] Go to Automations → New Automation
- [ ] Name: "Recipe Promo", Trigger: Comment, Keywords: `RECIPE`
- [ ] DM Message: "Hey! 🎉 Here's your free recipe guide!"
- [ ] Enable Follow Gate → not_follower: "Send follow-gate message"
- [ ] Save → Appears in list ✓

### Simulator
- [ ] Go to Simulator tab
- [ ] Username: `sarah123`, Trigger: comment, Text: `RECIPE`
- [ ] Toggle "Simulate as follower" ON
- [ ] Click Run → Result: ✅ DM Sent! ✓
- [ ] Check DM Logs tab → Entry appears ✓
- [ ] Check Subscribers tab → `sarah123` appears ✓
- [ ] Run again with follower OFF + Follow Gate = Skipped or follow message ✓

### Billing
- [ ] Go to Billing tab → See current plan (Free)
- [ ] Click Upgrade → Billing modal opens with Pro + Enterprise
- [ ] Razorpay popup appears (only if keys configured)

### Analytics
- [ ] Go back to Dashboard → Chart shows activity from simulator ✓

---

## 🛡️ Security Features Built In

- **JWT tokens** — 30-day expiry, httpOnly cookies
- **bcrypt** — password hashing with salt rounds 12
- **Rate limiting** — 200 req/15min general, 20 req/15min for auth
- **Helmet** — security headers (XSS, CSRF protection)
- **CORS** — locked to your app URL in production
- **Razorpay signature** — payment verified server-side with HMAC
- **Plan limits** — server-side enforcement (can't bypass from frontend)
- **Input validation** — all inputs validated and sanitized
- **Per-user data isolation** — users only access their own data

---

## 🐛 Common Issues & Fixes

**"Google login not working"**
→ Check redirect URI in Google Console exactly matches `APP_URL/auth/google/callback`

**"Cannot find module" on startup**
→ Run `npm install` again

**"DM limit reached" in simulator**
→ Free plan = 100 DMs/month. Upgrade or wait for next month.

**App crashes on start**
→ Make sure `.env.local` has `JWT_SECRET` set

**Razorpay "order not found"**
→ Make sure both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set correctly

**Railway deploy fails**
→ Check `RAILWAY_TOKEN` secret is set in GitHub Secrets
