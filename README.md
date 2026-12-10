# Ultimate Discord Bot

## Current Status

This repository contains a Discord bot with a web dashboard. The following is an honest description of what is implemented.

### Implemented and loaded

The bot loads commands only from these categories (see `src/client.ts`):

- general, moderation, tickets, applications, roles
- leveling, giveaways, suggestions, polls, info
- config, welcome, logging

Core systems present:

- Ticket system with panels, buttons, modals, claim/close (handler in `src/systems/tickets/handler.ts`)
- Application system with forms and review (handler in `src/systems/applications/handler.ts`)
- Reaction and button roles (handler in `src/systems/roles/handler.ts`)
- Per-server bot nickname via Discord REST API (dashboard identity page)
- Permanent owner ID `1438172505423478916` with bypass
- Discord OAuth dashboard with guild access checks
- Shared Prisma models for settings
- `/config` command with identity, welcome, and moderation modals that write to the database

### Not loaded / not genuine

- `src/commands/extra/` contains ~200 files that only reply with a success message. They are **not loaded** by the client and should be treated as removed or non-functional. Do not rely on them.

### Build status

In the development environment used to prepare this repository:

- `npm install` repeatedly hung or was killed before completing.
- TypeScript (`tsc --version`) was successfully run once after a manual package extract (v5.6.3).
- Prisma client generation was not completed because the Prisma CLI package could not be fully installed.
- A full `tsc` build of the project has not been successfully completed in this environment.

### Setup (for a machine with a working npm)

```bash
npm install
npx prisma generate
npx prisma db push
npm run build
npm run deploy-commands
npm start
```

Dashboard:

```bash
cd dashboard && npm install && npm run dev
```

Required environment variables are listed in `.env.example`. `DASHBOARD_SECRET` is mandatory; the dashboard exits if it is missing.

### Limitations

- Guild-specific bot avatar from a URL is stored and previewed only. Discord does not reliably apply it. The global bot avatar is never changed.
- Full TypeScript compilation and automated test suite have not been verified in the environment where this was prepared.
- Live Discord testing requires a real bot token and the bot to be invited to servers.

## Bot-Hosting.net (Bun runtime)

If the hosting console reports `Error 127`, the configured startup executable may not exist in the container. This repository now includes Bun-specific scripts so the panel can run the bot without calling `npm` or `node` directly.

Configure the service with:

- **Install command:** `bun install`
- **Build command:** `bun run build:bun`
- **Prisma client generation:** `bun run db:generate:bun`
- **Startup command:** `bun run start:bun`

Run the Prisma generation step after installing dependencies and before building. Keep `DATABASE_URL=file:./dev.db` for this SQLite setup. The bot falls back to `file:./dev.db` if the host injects a non-SQLite URL; make sure the host's persistent storage includes the database file so data survives restarts.

Only run `bun run db:push:bun` when a schema change requires it. Back up the existing SQLite database first; never delete or reset the production database to fix a startup problem.

Required environment variables are listed in `.env.example`. Set `DISCORD_TOKEN`, `CLIENT_ID`, and a valid `DATABASE_URL` in the hosting panel. Enable the privileged **Server Members Intent** and **Message Content Intent** in the Discord Developer Portal if the features that use them are enabled.
