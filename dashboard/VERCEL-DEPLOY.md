# Lighting Bot Dashboard — Vercel deployment

The dashboard is served by a Vercel Node.js Function from `api/index.ts`. Import this repository into Vercel with the repository root as the project root.

## Required services

The bot and dashboard must use the **same PostgreSQL database**. The bot currently runs on Bot-Hosting; Vercel cannot access its local SQLite file. Create a PostgreSQL database and use its connection URL for both services. Do not merge the PostgreSQL branch into the bot's production branch until the database is configured and the bot host has the same `DATABASE_URL`.

## Vercel project settings

- Framework preset: Other
- Root directory: `./`
- Build command: `npx prisma generate && npx prisma db push && npm run build && npm run build:dashboard`
- Output directory: leave unset
- Install command: `npm install`

## Environment variables

Set these in Vercel Project → Settings → Environment Variables:

- `DATABASE_URL`: PostgreSQL connection string (include `?sslmode=require` when required by your provider)
- `DISCORD_TOKEN`: Lighting Bot token
- `CLIENT_ID`: Discord application ID
- `CLIENT_SECRET`: Discord OAuth2 client secret
- `DASHBOARD_SECRET`: long random session secret
- `REDIRECT_URI`: `https://YOUR-VERCEL-DOMAIN.vercel.app/auth/callback`
- `OWNER_ID`: bot owner's Discord user ID

Set the same `DATABASE_URL` on Bot-Hosting before deploying the PostgreSQL build to the bot. Keep all secrets in environment settings, never in Git.

## Discord OAuth setup

In Discord Developer Portal → OAuth2 → Redirects, add the exact same `REDIRECT_URI` used in Vercel. The app uses the `identify` and `guilds` OAuth scopes.

## Deploy

Import `PopcornParty/ultimate-discord-bot` in Vercel and select the `vercel-dashboard` branch for the first deployment. After adding environment variables, redeploy. Every push to the connected branch will trigger a new deployment.

## Important migration note

Changing the Prisma provider from SQLite to PostgreSQL does not copy existing bot records. Existing SQLite data must be exported and imported before switching the live bot. Keep the current production branch and Bot-Hosting deployment unchanged until that migration is completed and verified.
