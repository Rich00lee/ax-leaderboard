# Setup Guide

Full deployment guide for AX Leaderboard.

## Prerequisites

- Node.js 18+
- npm
- A [Supabase](https://supabase.com) project (free tier works)
- A [Vercel](https://vercel.com) account (or any Node.js hosting)

## 1. Supabase Setup

### Create Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **anon key** (Settings > API)
3. Note your **service_role key** (Settings > API > Service Role)

### Run Schema

Open the SQL Editor in your Supabase dashboard and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).

This creates:
- `users` table with API key support
- `usage_logs` table for Claude Code sessions
- `usage_events` table for Codex events
- Row Level Security policies
- Auto-insert trigger for new auth users

### Enable Google OAuth

1. Go to Authentication > Providers > Google
2. Enable Google provider
3. Add your Google OAuth client ID and secret
4. Set redirect URL to `https://your-domain.com/auth/callback`

### (Optional) Restrict Email Domains

To limit sign-ups to specific domains, update `lib/config.ts`:

```typescript
allowedDomains: ["yourcompany.com"],
```

## 2. Deploy to Vercel

### Option A: Deploy Button

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Rich00lee/ax-leaderboard)

### Option B: Manual Deploy

```bash
# Clone
git clone https://github.com/Rich00lee/ax-leaderboard.git
cd ax-leaderboard
npm install

# Set environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Build & verify
npm run build
npm run lint

# Deploy
npx vercel
```

## 3. Environment Variables

Set these in Vercel dashboard (Settings > Environment Variables) or in `.env.local`:

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only) |

## 4. User Onboarding

Once deployed, each team member needs to:

1. **Log in** with their Google account at your deployed URL
2. **Go to Settings** and copy the setup command
3. **Run the setup command** in their terminal
4. **Run the first collection** manually (command shown in Settings)
5. After that, collection runs automatically every hour

## 5. Customization

### Branding

Edit `lib/config.ts` to change app name, subtitle, locale, etc.

### Tiers

Edit `lib/tiers.ts` to customize tier names, emojis, colors, and token thresholds.

### Pricing

Edit `lib/pricing.ts` to update model pricing for cost calculations.

### Events

Edit `EVENT_CONFIG` in `lib/config.ts` to configure gamification events.

## Troubleshooting

### "No new sessions" on first collection
- Make sure you've used Claude Code or Codex at least once
- Check that `~/.claude/projects/` or `~/.codex/sessions/` directories exist

### Login fails
- Verify Google OAuth is enabled in Supabase
- Check that the redirect URL matches your domain
- If using `allowedDomains`, verify the email domain is listed

### Data not appearing
- Run the collector manually and check the output
- Check `~/.claude-leaderboard/collector.log` for errors
- Verify the API key matches (Settings page shows current key)
