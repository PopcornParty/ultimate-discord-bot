# Working commands (loaded at runtime)

These are the only commands shipped and loaded. Stub categories were removed.

- `/8ball`
- `/accept`
- `/addrole`
- `/application`
- `/avatar`
- `/ban`
- `/botinfo`
- `/choose`
- `/claim`
- `/close`
- `/coinflip`
- `/config`
- `/dice`
- `/giveaway`
- `/help`
- `/invite`
- `/kick`
- `/leaderboard`
- `/lock`
- `/ping`
- `/poll`
- `/purge`
- `/rank`
- `/reject`
- `/removerole`
- `/rps`
- `/serverinfo`
- `/setgoodbye`
- `/setlog`
- `/setup`
- `/setwelcome`
- `/setxp`
- `/slowmode`
- `/suggest`
- `/ticketpanel`
- `/timeout`
- `/unban`
- `/unlock`
- `/userinfo`
- `/warn`
- `/welcomerole`

**Total: 41 commands**

## Verify locally

```bash
npm install
cp .env.example .env   # fill values
npx prisma generate && npx prisma db push
npm test
npm run build
npm run deploy-commands
npm start
```
