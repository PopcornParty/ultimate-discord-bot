import * as fs from 'fs';
import * as path from 'path';

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) { console.log(`  PASS: ${msg}`); passed++; }
  else { console.error(`  FAIL: ${msg}`); failed++; }
}

console.log('=== Ultimate Discord Bot – Core Tests ===\n');

const constants = fs.readFileSync(path.join(process.cwd(), 'src/constants.ts'), 'utf8');
assert(constants.includes('1438172505423478916'), 'Owner ID is permanently hard-coded');

const configCmd = fs.readFileSync(path.join(process.cwd(), 'src/commands/config/config.ts'), 'utf8');
assert(!configCmd.includes('setDefaultMemberPermissions'), '/config has no default permission restriction');
assert(configCmd.includes('isOwner'), '/config checks owner inside execute');

const server = fs.readFileSync(path.join(process.cwd(), 'dashboard/src/server.ts'), 'utf8');
assert(server.includes('discord.com/api/v10/guilds/'), 'Dashboard calls Discord REST for nickname');
assert(server.includes('httpOnly: true'), 'Session cookie is httpOnly');
assert(server.includes('DASHBOARD_SECRET is required'), 'No fallback session secret');

const ticketH = fs.readFileSync(path.join(process.cwd(), 'src/systems/tickets/handler.ts'), 'utf8');
assert(ticketH.includes('guild.channels.create'), 'Ticket handler creates a channel');
assert(ticketH.includes('client.prisma.ticket.create'), 'Ticket handler persists to database');

const appH = fs.readFileSync(path.join(process.cwd(), 'src/systems/applications/handler.ts'), 'utf8');
assert(appH.includes('handleApplicationButton'), 'Application button handler exists');
assert(appH.includes('handleApplicationModal'), 'Application modal handler exists');

const rolesH = fs.readFileSync(path.join(process.cwd(), 'src/systems/roles/handler.ts'), 'utf8');
assert(rolesH.includes('handleRoleButton'), 'Role button handler exists');
const joinroles = fs.readFileSync(path.join(process.cwd(), 'src/commands/roles/joinroles.ts'), 'utf8');
assert(joinroles.includes('autoRoles'), 'joinroles writes autoRoles to database');

const schema = fs.readFileSync(path.join(process.cwd(), 'prisma/schema.prisma'), 'utf8');
for (const model of ['Guild', 'Ticket', 'Application', 'Warning', 'Level', 'Giveaway']) {
  assert(schema.includes(`model ${model}`), `Schema has model ${model}`);
}
assert(schema.includes('botNickname'), 'Schema stores per-server botNickname');

const client = fs.readFileSync(path.join(process.cwd(), 'src/client.ts'), 'utf8');
assert(client.includes('throw new Error'), 'Deploy throws instead of silently truncating');
assert(!client.includes('commands.splice'), 'Deploy does not splice commands');

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);
