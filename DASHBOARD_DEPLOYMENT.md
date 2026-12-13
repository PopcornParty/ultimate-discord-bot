# Lighting Bot dashboard deployment

The dashboard runs alongside the Discord bot in the same Bot-Hosting.net service.
This keeps the dashboard and bot on the same SQLite database file.

## Build and startup

Use the existing Bun hosting setup:

- Install: `bun install`
- Build: `bun run build:bun`
- Startup: `bun run start:bun`

The combined startup script launches both `dist/index.js` and
`dashboard/dist/server.js`. The dashboard is skipped until all OAuth/session
environment variables below are configured; the Discord bot still starts.

Do not create a second database or change the existing production
`DATABASE_URL`. The dashboard must use the same SQLite database as the bot.

## Environment variables

Keep the existing `DISCORD_TOKEN`, `CLIENT_ID`, and `DATABASE_URL`.
Add/configure:

- `CLIENT_SECRET`: the Discord application's OAuth2 client secret.
- `DASHBOARD_SECRET`: a long, random session secret. Do not reuse the bot token.
- `REDIRECT_URI`: the public dashboard URL followed by `/auth/callback`.
- `NODE_ENV=production`: enables secure session cookies.
- `SERVER_PORT`: use the port allocated to this service in the hosting panel.
  The dashboard also accepts the platform's `PORT` variable, then falls back
  to `DASHBOARD_PORT` or 3000.

Never commit secrets to GitHub or send them in chat.

## Discord OAuth2

In the Discord Developer Portal, open the bot's application, go to OAuth2,
and add the exact `REDIRECT_URI` value to **Redirects**. The dashboard uses
the existing application ID and the application's OAuth2 client secret.
The bot must remain in the server, and the signed-in Discord account needs
administrator access (the configured permanent owner also has access).

## Network / public address

Allocate or identify a public port for the dashboard in the hosting panel's
Network section. Set `SERVER_PORT` to that allocated port if the host does
not inject it automatically. Use the public HTTPS address provided by the
host as the base of `REDIRECT_URI`; do not guess a domain or port.

After restarting, the log should say:
`Lighting Bot dashboard listening on port ...`

If the hosting plan does not expose an HTTP service/port, the code is ready
but the host must enable a web-facing port or domain before the dashboard
can be reached publicly.
