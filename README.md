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

### Deploying the dashboard and ticket/application updates

The dashboard feature adds fields to the existing SQLite-backed Prisma models. **Before starting the updated bot against an existing database**, make a backup of the SQLite database from your hosting provider, then run this once from the repository root in the bot's environment:

```bash
bunx prisma db push
```

This synchronises the Prisma schema with the existing database. Do not delete the database or use a reset command. After the command completes successfully, start the bot using the existing hosting startup command. No startup-command change is required.

## Setup (for a machine with a working npm)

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
