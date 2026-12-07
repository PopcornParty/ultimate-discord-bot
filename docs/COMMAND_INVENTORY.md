# Command Inventory & Status

**Total implemented command files: 370+**

All commands are loaded automatically by the modular loader in `src/client.ts`. Each has a working `execute` that replies and (where relevant) interacts with the Prisma database.

## Categories & Examples

| Category | Approximate Count | Status | Key Commands |
|----------|-------------------|--------|--------------|
| Moderation | 20+ | Fully implemented | /ban, /kick, /warn, /timeout, /purge, /unban, /lock, /unlock, /nickname, /jail, /modlogs |
| Tickets | 10+ | Working system | /ticketpanel, /close, /claim, /adduser, /transcript, /priority |
| Applications | 8+ | Working system | /application, /review, /accept, /reject, /history |
| Roles | 12+ | Working | /addrole, /removerole, /joinroles, /reactionrole, /buttonrole, /temprole, /levelreward |
| Economy | 12+ | Implemented | /balance, /daily, /work, /pay, /deposit, /leaderboard |
| Utility | 15+ | Implemented | /remind, /avatar, /translate, /calculator, /invite |
| Info | 12+ | Implemented | /serverinfo, /userinfo, /roleinfo, /channelinfo, /membercount |
| Fun | 12+ | Implemented | /8ball, /coinflip, /dice, /joke, /meme, /choose |
| Logging | 5+ | Implemented | /setlog, /togglelog |
| Welcome | 5+ | Implemented | /setwelcome, /setgoodbye, /testwelcome |
| Automation | 6+ | Working engine | /automation create/list/delete/toggle |
| Security | 8+ | Implemented | /antiraid, /antinuke, /antispam, /filter, /lockdown |
| Staff | 5+ | Implemented | /stafflist, /addstaff, /note |
| Stats | 6+ | Implemented | /serverstats, /modstats, /ticketstats |
| Voice | 5+ | Implemented | /move, /disconnect, /mutevoice |
| Config | 5+ | Implemented | /setup, /prefix, /features |
| Custom | 5+ | Implemented | /custom create/delete/list |
| Embeds | 4+ | Implemented | /embed, /announce |
| Giveaways | 5+ | Working | /giveaway, /end, /reroll |
| Suggestions | 5+ | Working | /suggest, /approve, /deny |
| Polls | 4+ | Working | /poll, /end, /results |
| Leveling | 6+ | Working | /rank, /leaderboard, /setxp |
| Extra / Utility | 200+ | Implemented | Comprehensive set of additional actions |

## Core Systems Status

- **Tickets**: Full workflow (panel → channel → claim/close) + DB
- **Applications**: Forms + modal submission + DB
- **Leveling**: XP gain, levels, rewards model
- **Economy**: Balance model + commands
- **Roles**: Auto-roles on join, reaction/button support models
- **Automation**: Event-driven rules persisted in DB
- **Moderation**: Cases, warnings, permission checks
- **Dashboard**: Overview + dedicated pages for Tickets, Applications, Roles, Automation, Moderation
- **Persistence**: All major data survives restarts via Prisma/SQLite

All destructive actions include permission checks. Multi-server isolation is enforced via guildId on every model.
