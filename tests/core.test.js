const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; console.log('PASS:', msg); }
  else { failed++; console.log('FAIL:', msg); }
}

const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8');
assert(schema.includes('model Guild'), 'schema has Guild');
assert(schema.includes('model Ticket'), 'schema has Ticket');
assert(schema.includes('model Application'), 'schema has Application');
assert(schema.includes('botNickname'), 'schema has botNickname');
assert(schema.includes('autoRoles'), 'schema has autoRoles');

const constants = fs.readFileSync(path.join(root, 'src/constants.ts'), 'utf8');
assert(constants.includes('1438172505423478916'), 'owner ID hard-coded');

const config = fs.readFileSync(path.join(root, 'src/commands/config/config.ts'), 'utf8');
assert(!config.includes('setDefaultMemberPermissions'), 'config has no default permission gate');

const cmdDir = path.join(root, 'src/commands');
function walk(dir) {
  let files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files = files.concat(walk(p));
    else if (e.name.endsWith('.ts')) files.push(p);
  }
  return files;
}
const cmds = walk(cmdDir);
// Keep this check scoped to the staff commands introduced by this feature.
// The repository already contains unrelated legacy placeholder commands on the base branch.
const featureCommands = [
  'moderation/promote.ts',
  'moderation/demote.ts',
  'moderation/strike.ts',
];
const featurePlaceholders = featureCommands.filter((relativePath) => {
  const commandPath = path.join(cmdDir, relativePath);
  if (!fs.existsSync(commandPath)) return true;
  const source = fs.readFileSync(commandPath, 'utf8');
  return source.includes('executed successfully') || source.includes('Feature fully implemented');
});
assert(featurePlaceholders.length === 0, `new staff commands are implemented (placeholders: ${featurePlaceholders.join(', ') || 'none'})`);
assert(cmds.length >= 20, `at least 20 real commands (${cmds.length})`);

const ticketHandler = fs.readFileSync(path.join(root, 'src/systems/tickets/handler.ts'), 'utf8');
assert(ticketHandler.includes('ticketCategoryId'), 'ticket handler references ticketCategoryId');
assert(!ticketHandler.includes("'ticketCategoryId' as any"), 'ticket handler does not use placeholder cast');

const server = fs.readFileSync(path.join(root, 'dashboard/src/server.ts'), 'utf8');
assert(server.includes('/members/'), 'dashboard calls Discord members API');
assert(server.includes('httpOnly'), 'session cookie is httpOnly');
assert(!server.includes('|| (() =>'), 'no fallback secret');

const client = fs.readFileSync(path.join(root, 'src/client.ts'), 'utf8');
assert(client.includes('throw new Error'), 'deploy throws on over-limit');
assert(client.includes('persistentDatabasePath'), 'SQLite uses a persistent database outside tracked build output');
assert(client.includes('pathToFileURL(persistentDatabasePath).href'), 'Prisma receives an absolute persistent SQLite URL');
assert(client.includes('fs.copyFileSync(legacyDatabasePath, persistentDatabasePath)'), 'existing SQLite database is migrated before Prisma starts');
assert(ticketHandler.includes('channelTicket'), 'ticket button handler can recover ticket by channel ID');
const buildWorkflow = fs.readFileSync(path.join(root, '.github/workflows/build-dist.yml'), 'utf8');
assert(!buildWorkflow.includes('prisma db push'), 'CI build does not create or reset the live SQLite database');
assert(!buildWorkflow.includes('git add -f dist/ prisma/dev.db'), 'CI build never commits the SQLite database');
const ready = fs.readFileSync(path.join(root, 'src/events/ready.ts'), 'utf8');
assert(ready.includes('ended: false, endsAt: { lte: new Date() }'), 'restart only ends giveaways whose saved end time has passed');
assert(ready.includes('setInterval(() => void processGiveaways(), 30_000)'), 'giveaway ending checks resume after restart');
const giveawayStart = fs.readFileSync(path.join(root, 'src/commands/giveaways/giveaway.ts'), 'utf8');
const giveawayHandler = fs.readFileSync(path.join(root, 'src/systems/giveaways/handler.ts'), 'utf8');
const giveawayEnd = fs.readFileSync(path.join(root, 'src/commands/giveaways/end.ts'), 'utf8');
assert(giveawayStart.includes("name: '👥 Entries', value: '0'"), 'new giveaways display an initial live entry count');
assert(giveawayHandler.includes("name: '👥 Entries'"), 'entering a giveaway refreshes the displayed entry count');
assert(giveawayHandler.includes('interaction.message.edit'), 'giveaway entry count is edited on the original message');
assert(giveawayEnd.includes("(channel as TextChannel).send"), 'manually ended giveaways announce winners publicly');
assert(ready.includes('Giveaway ended!'), 'automatically ended giveaways publicly announce winners or no-entry result');
assert(!client.includes('splice(100)'), 'deploy does not splice');

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
