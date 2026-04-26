# Ledger

A polished, dark-themed expense tracker PWA. Built with Next.js 15, Supabase, and TanStack Query.
Installable on iPhone via Safari (Add to Home Screen), works offline, and deploys to Vercel with zero config.

## Features

- Multi-sheet ledger (Daily / Business / Travel etc.) — each sheet has its own transactions.
- Income + expense logging with custom numeric keypad, optional notes, and date picker.
- User-managed categories with custom icon + color, shared across sheets.
- Stats per sheet or across all sheets — donut chart with date-range filters (Today/Week/Month/Year/All).
- Tap any category in stats to drill into all of its transactions.
- Magic-link email auth (Supabase). Data is per-user via Postgres RLS.
- Offline-first: reads served from IndexedDB cache, writes queued in an outbox and synced on reconnect.
- Installable PWA with iOS splash images and proper manifest.

## Setup

### 1. Install dependencies

```bash
cd app
pnpm install
```

### 2. Generate PWA assets (icons + iOS splash images)

```bash
pnpm gen-assets
```

This rasterizes `public/icons/icon.svg` into all required sizes. Edit the SVG and re-run anytime
to refresh the brand mark.

### 3. Create the Supabase project

- Sign in to [supabase.com](https://supabase.com), create a new project.
- Copy the **Project URL** and **anon public key** from Settings → API.

### 4. Apply the schema

You have two options:

**a) Local Supabase** (full local dev):
```bash
pnpm dlx supabase start
pnpm dlx supabase db push
```

**b) Push migrations to your hosted project:**
```bash
pnpm dlx supabase link --project-ref <YOUR-PROJECT-REF>
pnpm dlx supabase db push
```

The migration in `supabase/migrations/0001_init.sql` creates `profiles`, `sheets`, `categories`,
`transactions`, RLS policies, and a signup trigger that seeds default categories for new users.

### 5. Configure env

```bash
cp .env.local.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

In Supabase Auth settings, add your local + production URLs to "Site URL" and "Redirect URLs":
- `http://localhost:3000`
- `http://localhost:3000/auth/callback`
- `https://your-vercel-domain/auth/callback`

### 6. Run

```bash
pnpm dev
```

Visit http://localhost:3000.

## Deploying to Vercel

1. Push `app/` to GitHub.
2. Import the project in Vercel (root directory: `app`).
3. Add the env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `NEXT_PUBLIC_SITE_URL` (your Vercel URL).
4. Deploy. Service worker is generated automatically by `@ducanh2912/next-pwa` in production.

## Installing on iPhone

1. Open the deployed URL in Safari.
2. Tap the Share icon → "Add to Home Screen".
3. Launch from the home screen — the app opens fullscreen with no browser chrome and uses the
   correct iOS splash image for your device.

## Project structure

```
app/
├── src/
│   ├── app/                      # Next.js App Router pages
│   │   ├── (auth)/login          # Magic-link login
│   │   ├── auth/callback         # Supabase OAuth callback
│   │   └── (app)/                # Protected app shell
│   │       ├── page.tsx          # Sheets Home
│   │       ├── sheets/[id]/      # Sheet Detail + Settings + Tx
│   │       ├── stats/            # Stats + Category Detail
│   │       ├── categories/       # Manage Categories
│   │       └── profile/          # Profile + currency + sign out
│   ├── components/               # UI building blocks
│   ├── lib/
│   │   ├── supabase/             # Client + Server clients
│   │   ├── query/                # TanStack Query hooks + persister
│   │   ├── offline/outbox.ts     # Queued mutations for offline
│   │   ├── format.ts             # Currency + date formatting
│   │   ├── icons.ts              # Lucide icon whitelist
│   │   └── dateRange.ts          # Range filter logic
│   └── middleware.ts             # Auth redirect + session refresh
├── supabase/migrations/          # SQL migrations
└── public/                       # manifest, icons, splash
```
