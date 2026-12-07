# Discord Developer Portal Setup

1. Create application at https://discord.com/developers/applications
2. Bot section:
   - Reset Token → paste into `.env` as `DISCORD_TOKEN`
   - Enable MESSAGE CONTENT INTENT
   - Enable SERVER MEMBERS INTENT
3. OAuth2 section:
   - Redirects: add `http://localhost:3000/auth/callback`
   - Copy Client ID → `CLIENT_ID`
   - Copy Client Secret → `CLIENT_SECRET`
4. Generate invite URL:
   - Scopes: bot, applications.commands
   - Permissions: Administrator (recommended for full features) or granular
5. Invite bot to your test server
6. Set `OWNER_ID` to your Discord user ID (right click profile → Copy ID with Developer Mode on)

## Environment Variables

See `.env.example`

Never commit `.env`.
