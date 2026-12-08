const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
let passed = 0, failed = 0;
function check(condition, label) {
  if (condition) { passed++; console.log('PASS:', label); }
  else { failed++; console.error('FAIL:', label); }
}
const schema = read('prisma/schema.prisma');
const ticket = schema.slice(schema.indexOf('model Ticket {'), schema.indexOf('\n}', schema.indexOf('model Ticket {')) + 2);
const app = schema.slice(schema.indexOf('model Application {'), schema.indexOf('\n}', schema.indexOf('model Application {')) + 2);
check(ticket.includes('staffRoleId') && ticket.includes('type'), 'tickets persist category and assigned staff role');
check(ticket.includes('closedAt') && ticket.includes('closedBy') && ticket.includes('reopenedBy') && ticket.includes('deletedBy'), 'ticket lifecycle metadata is persisted');
check(app.includes('type') && app.includes('reviewedBy') && app.includes('reviewedAt') && app.includes('moreInfo'), 'application review state is persisted');
const dash = read('src/systems/dashboard/handler.ts');
check(dash.includes('if (!isOwner(interaction.user.id)) return deny(interaction);'), 'dashboard button, select and modal handlers enforce owner access');
check(dash.includes('dash_set_spawner') && dash.includes('cfg.spawnerRoleId = roleId'), 'Spawner Team role can be configured per server');
check(dash.includes('dash_category_staff') && dash.includes('dash_set_category_role_') && dash.includes('category.staffRoleId = roleId'), 'custom ticket categories can be assigned individual staff roles');
check(read('src/events/interactionCreate.ts').includes("customId === 'dash_category_staff'"), 'category staff selector is routed to dashboard handler');
check(dash.includes('form.questions.push(question)') && dash.includes('form.questions.pop()') && dash.includes('form.questions.splice'), 'application form questions can be added, removed and reordered');
check(dash.includes('dash_form_question_') && dash.includes('dash_form_qedit_') && dash.includes('dash_form_qup_') && dash.includes('dash_form_qdown_') && dash.includes('dash_form_qremove_'), 'any application question can be selected, edited, moved up/down or removed');
check(read('src/events/interactionCreate.ts').includes("customId.startsWith('dash_form_question_')"), 'application question picker is routed');
check(['builder','staff','partner'].every(t => dash.includes(`label: '${t === 'partner' ? 'Partner Manager' : t[0].toUpperCase()+t.slice(1)}'`)), 'the three requested application types are exposed');
const tickets = read('src/systems/tickets/handler.ts');
check(tickets.includes('category.staffRoleId || cfg.staffRoleId || cfg.ticketManagerRoleId'), 'ticket categories resolve their assigned staff role');
check(tickets.includes('ticket.staffRoleId') && tickets.includes('ticket_confirmdelete_'), 'ticket controls authorize assigned staff and confirm deletion');
check(tickets.includes('ticket_reopen_') && tickets.includes("status: 'closed'"), 'closing preserves tickets and supports reopening');
const applications = read('src/systems/applications/handler.ts');
check(applications.includes('slice(start, start + 5)') && applications.includes('draft.answers'), 'application answers are carried across modal batches');
check(applications.includes('reviewerHasAccess') && applications.includes('updateMany'), 'application decisions are permission-checked and guarded against duplicate decisions');
const routes = read('src/events/interactionCreate.ts');
check(routes.includes("customId.startsWith('dash_')") && routes.includes("customId.startsWith('app_modal_')"), 'dashboard and application interactions are routed');
check(tickets.includes('return [primary, secondary]') && !tickets.includes('components: [ticketControls('), 'ticket controls use valid Discord action-row limits');
check(tickets.includes("ticket.type === 'spawner'") && tickets.includes("ticket.type !== 'spawner'"), 'Spawner Team ticket permissions exclude general staff roles');
check(dash.includes('action.match(/^form_q(edit|up|down|remove)_([a-z]+)_(\\d+)$/)'), 'question selector parses numeric question indexes');
const config = read('src/systems/dashboard/config.ts');
check(config.includes('structuredClone(DEFAULT_CATEGORIES)') && config.includes('structuredClone(DEFAULT_FORMS)'), 'default dashboard config is cloned before edits');
check(!dash.includes(".join('\\\\n')"), 'dashboard lists use real line breaks');
check(applications.includes("status: 'draft'") && applications.includes('reviewNotes: JSON.stringify({ form, nextIndex: 0, createdAt })'), 'application drafts are persisted in SQLite');
check(applications.includes("where: { id: token }") && applications.includes("status === 'draft'") && applications.includes("reviewNotes || '{}'"), 'unfinished applications can be restored after a bot restart');
check(applications.includes("status: 'pending', reviewNotes: null"), 'completed draft is promoted to pending without duplicating the application');
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
