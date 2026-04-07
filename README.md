# AX Leaderboard

Real-time leaderboard for tracking AI coding tool usage across your team. Supports **Claude Code** and **Codex** out of the box.

## Features

- **Real-time leaderboard** — Token usage, session count, cost tracking per user
- **Multi-source collection** — Claude Code + Codex sessions normalized into a common schema
- **Period filtering** — Daily / Weekly / Monthly / All-time
- **Rank changes** — Previous period comparison with rank movement indicators
- **10-tier progression system** — Cumulative token-based tiers with 1-3 levels each
- **Tier-up celebration** — Confetti animation on tier upgrade
- **Event system** — Configurable gamification events with rewards
- **Cross-platform collectors** — Bash (Mac/Linux) + PowerShell (Windows), auto-scheduled
- **TV dashboard** — Full-screen leaderboard for office displays (`/tv`)
- **Mobile-friendly** — Responsive design with bottom navigation

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL + Auth)
- **Hosting**: Vercel (recommended)

## Quick Start

```bash
git clone https://github.com/Rich00lee/ax-leaderboard.git
cd ax-leaderboard
npm install
npm run dev
# http://localhost:3000
```

See [SETUP.md](./SETUP.md) for full deployment instructions.

## Configuration

Most settings can be customized via **environment variables** in `.env.local` — no code changes needed. For complex items (themes, tiers), choose a **preset** via env var or edit the source directly.

### Environment Variables

```bash
# Required: Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Branding (optional)
NEXT_PUBLIC_APP_NAME=My Leaderboard
NEXT_PUBLIC_APP_TITLE=My Leaderboard
NEXT_PUBLIC_APP_SUBTITLE=team ai usage
NEXT_PUBLIC_LOCALE=en

# Access control (optional, comma-separated, empty = allow all)
NEXT_PUBLIC_ALLOWED_DOMAINS=yourcompany.com,partner.com

# Auth provider (optional: google | github | email)
NEXT_PUBLIC_AUTH_PROVIDER=google

# Theme preset (optional: cyber | minimal | corporate)
NEXT_PUBLIC_THEME=cyber

# Tier preset (optional: rocket | gaming | corporate)
NEXT_PUBLIC_TIER_PRESET=rocket

# Event (optional, disabled by default)
NEXT_PUBLIC_EVENT_ACTIVE=true
NEXT_PUBLIC_EVENT_TITLE=Sprint Challenge
NEXT_PUBLIC_EVENT_START=2026-04-01T00:00:00+09:00
NEXT_PUBLIC_EVENT_END=2026-04-30T23:59:59+09:00
```

### Themes

| Preset | Style | Best for |
|--------|-------|----------|
| `cyber` | Dark, neon glow, gaming aesthetic | Dev teams, hackathons |
| `minimal` | Dark, subdued, clean | General use |
| `corporate` | Light, professional | Enterprise, office displays |

### Auth Providers

| Provider | Setup required |
|----------|----------------|
| `google` | Enable Google in Supabase Auth |
| `github` | Enable GitHub in Supabase Auth |
| `email` | Enable Email OTP in Supabase Auth |

### Tier Presets

| Preset | Theme | Names |
|--------|-------|-------|
| `rocket` | Space launch | 조립중 → 점화 → 이륙 → ... → 빅뱅 |
| `gaming` | RPG ranks | Rookie → Bronze → Silver → ... → Mythic |
| `corporate` | Business | Starter → Associate → ... → Chairman |

Custom tiers: edit `lib/tiers.ts` directly.

### Event System

Events are disabled by default. Set `NEXT_PUBLIC_EVENT_ACTIVE=true` and configure dates to enable gamification events with tier upgrade tracking and usage rewards.

## API Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/leaderboard?period=weekly` | GET | Required | Leaderboard data |
| `/api/leaderboard/public` | GET | None | Public leaderboard (no user IDs) |
| `/api/usage` | POST | Bearer | Ingest collected usage data |
| `/api/setup` | GET | None | Mac/Linux setup script |
| `/api/setup?platform=windows` | GET | None | Windows setup script |
| `/api/collector` | GET | None | Latest collector script |
| `/api/settings/generate-key` | POST | Required | Generate API key |

## Tier System

Cumulative token-based progression:

| Emoji | Tier | Tokens |
|-------|------|--------|
| :wrench: | Assembly | 0 - 1M |
| :fire: | Ignition 1-3 | 1M - 10M |
| :rocket: | Liftoff 1-3 | 10M - 100M |
| :cloud: | Atmosphere 1-3 | 100M - 500M |
| :earth_africa: | Orbit 1-3 | 500M - 2B |
| :ringed_planet: | Exploration 1-3 | 2B - 10B |
| :star: | Star 1-3 | 10B - 50B |
| :milky_way: | Galaxy 1-3 | 50B - 200B |
| :boom: | Supernova 1-3 | 200B - 1T |
| :dizzy: | Big Bang | 1T+ |

Tiers are customizable in `lib/tiers.ts`.

## Data Collection

1. Users log in and generate an API key in Settings
2. Run the setup command (copied from Settings page)
3. Collector auto-runs every hour via launchd (Mac) or Task Scheduler (Windows)
4. Collector parses local session files and sends token data to the server

## License

[MIT](./LICENSE)
