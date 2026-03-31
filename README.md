# Finance Hub

A personal finance dashboard that connects to your bank accounts via Plaid, tracks spending, and emails you and your wife periodic reports.

## Features

- **Account Overview** — all balances in one place across banks, credit cards, and loans
- **Transaction History** — searchable, filterable transactions from all accounts
- **Spending Breakdown** — pie and bar charts by category
- **Monthly Trends** — 12-month income vs. spending with savings tracking
- **Email Reports** — weekly or monthly summaries sent to any email addresses
- **Auto Sync** — manual sync button + automated Vercel Cron jobs

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | PostgreSQL via Prisma (Supabase recommended) |
| Financial Data | Plaid |
| Email | Resend |
| Charts | Recharts |
| Deployment | Vercel |

---

## Setup Guide

### Step 1 — Clone & install

```bash
# Push to GitHub first, then:
git clone https://github.com/YOUR_USERNAME/finance-hub.git
cd finance-hub
npm install
```

### Step 2 — Set up Supabase (database)

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. Go to **Settings → Database → Connection string** and copy the **URI** (connection pooler).
3. Replace `[YOUR-PASSWORD]` with your project password.

> Alternatively, use **Vercel Postgres** (Neon): in your Vercel dashboard, go to **Storage → Create Database → Postgres**.

### Step 3 — Set up Plaid

1. Log in to [dashboard.plaid.com](https://dashboard.plaid.com).
2. Go to **Team Settings → Keys** and copy your **Client ID** and **Sandbox Secret**.
3. When you're ready to go live, request **Development** or **Production** access and use those credentials.

### Step 4 — Set up Resend (email)

1. Sign up at [resend.com](https://resend.com) — free tier allows 100 emails/day.
2. Create an **API Key**.
3. Add and verify your sending domain (or use the Resend shared domain for testing).

### Step 5 — Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with your actual values:

```env
DATABASE_URL="postgresql://..."

PLAID_CLIENT_ID="your_client_id"
PLAID_SECRET="your_sandbox_secret"
PLAID_ENV="sandbox"

NEXT_PUBLIC_APP_URL="http://localhost:3000"

RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="Finance Hub <reports@yourdomain.com>"

REPORT_RECIPIENTS="you@example.com,wife@example.com"

CRON_SECRET="generate_with: openssl rand -hex 32"
```

### Step 6 — Run database migrations

```bash
npm run db:push
```

This creates all the tables in your database.

### Step 7 — Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Click **Connect a Bank** to link your first institution.

> **Plaid Sandbox:** Use the test credentials — username: `user_good`, password: `pass_good`.

---

## Deploying to Vercel

### 1. Push to GitHub

```bash
git add .
git commit -m "initial commit"
git push origin main
```

### 2. Import to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo.
2. Vercel will auto-detect Next.js.

### 3. Add environment variables

In your Vercel project → **Settings → Environment Variables**, add all the variables from `.env.example` with your real values. For `NEXT_PUBLIC_APP_URL`, use your Vercel deployment URL (e.g. `https://finance-hub.vercel.app`).

### 4. Deploy

Click **Deploy**. Vercel will build and deploy your app.

### 5. Run the migration on production

In the Vercel dashboard → **Functions** tab, or locally with your production `DATABASE_URL`:

```bash
DATABASE_URL="your_production_db_url" npm run db:push
```

---

## Cron Jobs (Automated Email Reports)

`vercel.json` schedules two cron jobs:

| Job | Schedule | What it does |
|---|---|---|
| Weekly report | Every Monday at 8 AM UTC | Sends spending summary to all recipients |
| Monthly report | 1st of each month at 8 AM UTC | Sends full monthly report |

> Cron jobs require the **Vercel Pro plan** or higher. On the free Hobby plan, you can trigger reports manually via the **Settings → Send Test Report** button in the app.

Both endpoints are protected by `CRON_SECRET`.

---

## App Usage

### Connecting accounts

1. Click **Connect a Bank** anywhere in the app.
2. The Plaid Link dialog will open — search for your bank and log in with your bank credentials.
3. Repeat for as many institutions as you want.

### Syncing data

- Click the **Sync** button in the top-right to pull the latest transactions.
- Transactions are stored in your database so they load instantly.

### Email reports

1. Go to **Settings**.
2. Add email addresses (yours and your wife's).
3. Choose weekly or monthly frequency.
4. Set an optional monthly budget cap — reports will flag if you're over budget.
5. Click **Send Test Report** to try it immediately.

---

## Switching from Sandbox to Production

1. Log in to [dashboard.plaid.com](https://dashboard.plaid.com) and request **Development** or **Production** access.
2. Update your environment variables:
   - `PLAID_SECRET` → your Development/Production secret
   - `PLAID_ENV` → `development` or `production`
3. Re-deploy to Vercel.

> In Development mode you can connect real bank accounts (up to 100 items). Production requires Plaid approval.

---

## Project Structure

```
finance-hub/
├── app/
│   ├── page.tsx              ← Dashboard
│   ├── accounts/page.tsx     ← Account balances
│   ├── transactions/page.tsx ← Transaction history
│   ├── spending/page.tsx     ← Spending breakdown
│   ├── trends/page.tsx       ← Monthly trends
│   ├── settings/page.tsx     ← Settings & email config
│   └── api/
│       ├── plaid/            ← Plaid API routes
│       ├── transactions/     ← Transaction queries
│       ├── dashboard/        ← Dashboard data
│       ├── settings/         ← Settings CRUD
│       ├── email/            ← Send report
│       └── cron/             ← Scheduled jobs
├── components/               ← Shared UI components
├── emails/                   ← React Email templates
├── lib/                      ← Plaid client, Prisma, utils
├── prisma/schema.prisma      ← Database schema
└── vercel.json               ← Cron job config
```

---

## Need Help?

- **Plaid docs:** [plaid.com/docs](https://plaid.com/docs)
- **Resend docs:** [resend.com/docs](https://resend.com/docs)
- **Supabase docs:** [supabase.com/docs](https://supabase.com/docs)
- **Vercel docs:** [vercel.com/docs](https://vercel.com/docs)
