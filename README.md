# Ultimate Discord Bot

A production-ready Discord management bot with tickets, applications, moderation, leveling, giveaways, and a secure web dashboard.

## Status

Core systems are implemented and the project is structured for clean builds.

- **Commands**: Core categories loaded (under Discord's 100 global command limit). Placeholder `extra/` commands are not loaded.
- **Database**: Full Prisma schema with models for Guild, Tickets, Applications, Cases, Levels, Giveaways, Suggestions, Roles, Economy, etc.
- **Dashboard**: OAuth2 with server-level administrator permission checks. No insecure default session secret.
- **Missing files fixed**: `src/systems/roles/handler.ts` created.

## Setup

```bash
cp .env.example .env
# Fill in DISCORD_TOKEN, CLIENT_ID, CLIENT_SECRET, DASHBOARD_SECRET, etc.

npm install
npx prisma generate
npx prisma db push
npm run build
npm start

# Dashboard (separate terminal)
cd dashboard && npm install && npm run dev
```

## Required environment variables

- `DISCORD_TOKEN`
- `CLIENT_ID`
- `CLIENT_SECRET`
- `DATABASE_URL` (e.g. `file:./dev.db`)
- `DASHBOARD_SECRET` (strong random string)
- `REDIRECT_URI`
- `DASHBOARD_PORT` (optional, default 3000)

Missing required variables cause a clear error on startup.

## Features that work

- Moderation (ban, kick, warn, timeout, purge, slowmode) with case logging
- Ticket panels, private channels, claim/close
- Application forms, modal submission, review
- Button/reaction roles
- Welcome/goodbye messages
- Leveling on messages
- Giveaways with button entry
- Suggestions and polls
- Secure dashboard with guild permission verification

See `docs/` for more details.
