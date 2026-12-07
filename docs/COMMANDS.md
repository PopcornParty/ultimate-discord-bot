# Complete Command Documentation

The bot uses a modular command loader. Each file in `src/commands/<category>/` exports a command with `data` (SlashCommandBuilder) and `execute`.

## Implemented Commands (expandable)

### General
- `/ping` - Check latency
- `/help` - Help menu

### Moderation
- `/ban` - Ban a user with reason and message deletion
- `/kick` - Kick a user
- `/warn` - Issue a warning (logged + case)
- `/timeout` - Timeout a user
- `/purge` - Bulk delete messages
- `/slowmode` - Set channel slowmode

### Tickets
- `/ticketpanel` - Create dropdown ticket panel

### Applications
- `/application create` - Create application form
- `/application panel` - Send application button panel

### Leveling
- `/rank` - View XP and level

### Giveaways
- `/giveaway` - Start a giveaway with button entry

### Suggestions
- `/suggest` - Submit a suggestion with reactions

### Polls
- `/poll` - Create a reaction poll

### Embeds
- `/embed` - Create a custom embed

### Info
- `/serverinfo` - Server statistics
- `/userinfo` - User information + level
- `/botinfo` - Bot statistics

### Utility
- `/avatar` - Display user avatar

### Fun
- `/8ball` - Magic 8-ball
- `/coinflip` - Flip a coin

### Config
- `/setup` - Initialize guild settings

## Adding New Commands

1. Create `src/commands/<category>/<name>.ts`
2. Export default with `data` and `execute`
3. Restart bot or use deploy script
4. Commands auto-load

## Systems

- **Tickets**: Dropdown panels → private channel → claim/close buttons
- **Applications**: Button → Modal questions → DB storage
- **Leveling**: XP on messages (60s cooldown), level-up messages
- **Moderation**: All actions create Case records
- **Dashboard**: OAuth login, guild overview, stats cards

All data persists in SQLite via Prisma.
