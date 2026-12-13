import express from 'express';
import session from 'express-session';
import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import * as dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const PERMANENT_OWNER_ID = '1438172505423478916';
function isOwner(userId: string) { return userId === PERMANENT_OWNER_ID; }

dotenv.config({ path: path.join(__dirname, '../../.env') });

if (!process.env.DASHBOARD_SECRET || !process.env.CLIENT_ID || !process.env.CLIENT_SECRET || !process.env.REDIRECT_URI) {
  console.warn('Dashboard is disabled until DASHBOARD_SECRET, CLIENT_ID, CLIENT_SECRET and REDIRECT_URI are configured.');
} else {
const app = express();
app.set('trust proxy', 1); // Bot-Hosting terminates HTTPS at its edge proxy.
const prisma = new PrismaClient();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.DASHBOARD_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user: any, done) => done(null, user));
passport.deserializeUser((obj: any, done) => done(null, obj));

passport.use(new DiscordStrategy({
  clientID: process.env.CLIENT_ID!,
  clientSecret: process.env.CLIENT_SECRET!,
  callbackURL: process.env.REDIRECT_URI!,
  scope: ['identify', 'guilds'],
}, (accessToken, refreshToken, profile, done) => {
  process.nextTick(() => done(null, profile));
}));

app.get('/auth/discord', passport.authenticate('discord'));
app.get('/auth/callback', passport.authenticate('discord', { failureRedirect: '/' }), (req, res) => {
  res.redirect('/dashboard');
});
app.get('/logout', (req, res) => {
  req.logout(() => res.redirect('/'));
});

function ensureAuth(req: any, res: any, next: any) {
  if (req.isAuthenticated()) return next();
  res.redirect('/');
}

function ensureGuildAccess(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) return res.redirect('/');
  if (isOwner(req.user.id)) return next();
  const guildId = req.params.guildId;
  const guilds = req.user?.guilds || [];
  const hasAccess = guilds.some((g: any) => g.id === guildId && (g.permissions & 0x8));
  if (!hasAccess) {
    return res.status(403).send('You do not have administrator access to this server.');
  }
  next();
}

app.get('/', (req, res) => {
  res.render('index', { user: req.user });
});

app.get('/dashboard', ensureAuth, async (req: any, res) => {
  const guilds = req.user.guilds || [];
  res.render('dashboard', { user: req.user, guilds });
});

app.get('/dashboard/:guildId', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  let guild = await prisma.guild.findUnique({ where: { id: guildId }, include: { settings: true } });
  if (!guild) {
    guild = await prisma.guild.create({
      data: { id: guildId, name: 'Unknown' },
      include: { settings: true },
    });
  }
  const stats = {
    tickets: await prisma.ticket.count({ where: { guildId } }),
    applications: await prisma.application.count({ where: { guildId } }),
    warnings: await prisma.warning.count({ where: { guildId } }),
  };
  res.render('guild', { user: req.user, guildId, guild, stats });
});

app.get('/dashboard/:guildId/tickets', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const panels = await prisma.ticketPanel.findMany({ where: { guildId } });
  const tickets = await prisma.ticket.findMany({ where: { guildId }, take: 50, orderBy: { createdAt: 'desc' } });
  res.render('tickets', { user: req.user, guildId, panels, tickets, saved: req.query.saved === '1' });
});

app.get('/dashboard/:guildId/applications', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const forms = await prisma.applicationForm.findMany({ where: { guildId } });
  const apps = await prisma.application.findMany({ where: { guildId }, take: 50, orderBy: { createdAt: 'desc' } });
  res.render('applications', { user: req.user, guildId, forms, apps, saved: req.query.saved === '1' });
});


async function discordBotRequest(route: string, method: string, body?: any) {
  if (!process.env.DISCORD_TOKEN) throw new Error('DISCORD_TOKEN is not configured on the dashboard host.');
  const response = await fetch(`https://discord.com/api/v10${route}`, {
    method,
    headers: { Authorization: `Bot ${process.env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw new Error(`Discord API ${response.status}: ${await response.text()}`);
  return response.json();
}
app.post('/dashboard/:guildId/tickets', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const name = String(req.body.name || '').trim().slice(0, 80);
  const channelId = String(req.body.channelId || '').trim();
  const description = String(req.body.description || '').trim().slice(0, 1000);
  const lines = String(req.body.categories || '').split('\n').map((v: string) => v.trim()).filter(Boolean).slice(0, 5);
  const categories = lines.map((line: string) => {
    const [labelRaw, categoryIdRaw, rolesRaw] = line.split('|');
    return { label: String(labelRaw || '').trim().slice(0, 80), categoryId: String(categoryIdRaw || '').trim(), staffRoleIds: String(rolesRaw || '').split(',').map((v: string) => v.trim()).filter(Boolean) };
  });
  if (!name || !/^\d{17,20}$/.test(channelId) || !categories.length || categories.some((c: any) => !c.label || (c.categoryId && !/^\d{17,20}$/.test(c.categoryId)) || c.staffRoleIds.some((id: string) => !/^\d{17,20}$/.test(id)))) {
    return res.status(400).send('Enter a panel name, valid posting channel and 1–5 lines in the format: Ticket name | optional category channel ID | optional staff role IDs separated by commas.');
  }
  let panel: any = null;
  try {
    panel = await prisma.ticketPanel.create({ data: { guildId, name, channelId, categories: JSON.stringify(categories), description } });
    const rows = [{ type: 1, components: categories.map((category: any, i: number) => ({ type: 2, style: 1, label: category.label, custom_id: `ticket_open_${panel.id}_${i}` })) }];
    const posted: any = await discordBotRequest(`/channels/${channelId}/messages`, 'POST', { embeds: [{ title: name, description: description || 'Choose a ticket type below.', color: 15023645 }], components: rows });
    await prisma.ticketPanel.update({ where: { id: panel.id }, data: { messageId: posted.id } });
    return res.redirect(`/dashboard/${guildId}/tickets?saved=1`);
  } catch (error: any) {
    if (panel) await prisma.ticketPanel.delete({ where: { id: panel.id } }).catch(() => {});
    console.error(error);
    return res.status(502).send(`Could not publish panel: ${error.message}`);
  }
});
app.post('/dashboard/:guildId/applications', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const name = String(req.body.name || '').trim().slice(0, 45);
  const channelId = String(req.body.channelId || '').trim();
  const reviewChannelId = String(req.body.reviewChannelId || '').trim();
  const questions = String(req.body.questions || '').split('\n').map((v: string) => v.trim()).filter(Boolean).slice(0, 5).map((label: string) => ({ label: label.slice(0, 45), style: label.length > 35 ? 'PARAGRAPH' : 'SHORT', required: true }));
  const description = String(req.body.description || '').slice(0, 1000);
  if (!name || !/^\d{17,20}$/.test(channelId) || !/^\d{17,20}$/.test(reviewChannelId) || !questions.length) return res.status(400).send('Enter a form name, application channel, review channel and 1–5 questions.');
  let form: any = null;
  try {
    form = await prisma.applicationForm.create({ data: { guildId, name, type: 'staff', description, questions: JSON.stringify(questions), reviewChannelId } });
    await discordBotRequest(`/channels/${channelId}/messages`, 'POST', { embeds: [{ title: name, description: description || 'Press the button to apply.', color: 15023645 }], components: [{ type: 1, components: [{ type: 2, style: 1, label: 'Apply now', custom_id: `app_apply_${form.id}` }] }] });
    return res.redirect(`/dashboard/${guildId}/applications?saved=1`);
  } catch (error: any) {
    if (form) await prisma.applicationForm.delete({ where: { id: form.id } }).catch(() => {});
    console.error(error);
    return res.status(502).send(`Could not publish form: ${error.message}`);
  }
});

app.get('/dashboard/:guildId/roles', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  res.render('roles', { user: req.user, guildId, guild });
});

app.get('/dashboard/:guildId/automation', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const rules = await prisma.automation.findMany({ where: { guildId } });
  res.render('automation', { user: req.user, guildId, rules });
});

app.get('/dashboard/:guildId/moderation', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const settings = await prisma.guildSettings.findUnique({ where: { guildId } });
  res.render('moderation', { user: req.user, guildId, settings });
});

app.get('/dashboard/:guildId/identity', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  res.render('identity', {
    user: req.user,
    guildId,
    guild,
    saved: req.query.saved,
    applied: req.query.applied,
    error: req.query.error,
  });
});

app.post('/dashboard/:guildId/identity', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const { botNickname, botAvatarUrl, reset } = req.body;

  await prisma.guild.upsert({
    where: { id: guildId },
    update: {},
    create: { id: guildId, name: 'Unknown' },
  });

  let nickname: string | null = null;
  let avatarUrl: string | null = null;
  let error: string | null = null;

  if (reset) {
    await prisma.guild.update({
      where: { id: guildId },
      data: { botNickname: null, botAvatarUrl: null },
    });
  } else {
    nickname = (botNickname || '').trim() || null;
    avatarUrl = (botAvatarUrl || '').trim() || null;

    if (avatarUrl) {
      try {
        const u = new URL(avatarUrl);
        if (!['http:', 'https:'].includes(u.protocol)) {
          error = 'Avatar URL must use http or https.';
          avatarUrl = null;
        }
      } catch {
        error = 'Invalid avatar URL.';
        avatarUrl = null;
      }
    }

    if (!error) {
      await prisma.guild.update({
        where: { id: guildId },
        data: { botNickname: nickname, botAvatarUrl: avatarUrl },
      });
    }
  }

  let discordApplied = false;
  if (!error && process.env.DISCORD_TOKEN && process.env.CLIENT_ID) {
    try {
      const nickValue = reset ? null : nickname;
      const resp = await fetch(
        `https://discord.com/api/v10/guilds/${guildId}/members/${process.env.CLIENT_ID}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bot ${process.env.DISCORD_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ nick: nickValue }),
        }
      );
      discordApplied = resp.ok;
      if (!resp.ok) {
        console.error('Discord nickname update failed:', resp.status, await resp.text());
      }
    } catch (err) {
      console.error('Failed to call Discord API for nickname:', err);
    }
  }

  const qs = new URLSearchParams();
  if (error) qs.set('error', error);
  else qs.set('saved', '1');
  if (discordApplied) qs.set('applied', '1');
  res.redirect(`/dashboard/${guildId}/identity?${qs.toString()}`);
});

app.get('/dashboard/:guildId/staff', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  const settings = await prisma.guildSettings.findUnique({ where: { guildId } });
  let welcome: any = {};
  let dashboardConfig: any = {};
  let ranks: any[] = [];
  let roles: any[] = [];
  let channels: any[] = [];
  let discordError: string | null = null;
  try { welcome = JSON.parse(settings?.welcomeEmbed || '{}'); } catch {}
  try { dashboardConfig = JSON.parse(guild?.dashboardConfig || '{}'); } catch {}
  try {
    const [roleData, channelData] = await Promise.all([
      discordBotRequest(`/guilds/${guildId}/roles`, 'GET'),
      discordBotRequest(`/guilds/${guildId}/channels`, 'GET'),
    ]);
    roles = Array.isArray(roleData) ? roleData.filter((r: any) => !r.managed && r.name !== '@everyone').sort((a: any,b: any) => b.position-a.position) : [];
    channels = Array.isArray(channelData) ? channelData.filter((c: any) => [0,4].includes(c.type)).sort((a: any,b: any) => (a.type-b.type) || a.position-b.position) : [];
  } catch (error: any) {
    discordError = error?.message || 'Could not load Discord roles and channels.';
    console.error('Dashboard could not load guild roles/channels:', error);
  }
  try {
    const parsed = JSON.parse(settings?.staffHierarchy || '[]');
    ranks = Array.isArray(parsed) ? parsed.sort((a: any,b: any) => Number(a.position)-Number(b.position)) : [];
  } catch {}
  const savedRoleIds = [settings?.highStaffRoleId, settings?.staffRoleId, dashboardConfig.spawnerRoleId, dashboardConfig.ticketManagerRoleId, ...ranks.map((rank: any) => rank.roleId)].filter(Boolean);
  for (const id of savedRoleIds) if (!roles.some((role: any) => role.id === id)) roles.push({ id, name: `Saved role · ${id}`, managed: false, position: -1 });
  const savedChannelIds = [guild?.welcomeChannelId, settings?.staffLogChannelId, settings?.staffCheckChannelId].filter(Boolean);
  for (const id of savedChannelIds) if (!channels.some((channel: any) => channel.id === id)) channels.push({ id, name: `Saved channel · ${id}`, type: 0, position: -1 });
  res.render('staff', { user: req.user, guildId, guild, settings, welcome, dashboardConfig, ranks, roles, channels, discordError, saved: req.query.saved === '1' });
});

app.post('/dashboard/:guildId/staff', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const body = req.body;
  const int = (value: any, fallback: number, min: number, max: number) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const asArray = (value: any) => Array.isArray(value) ? value : value === undefined ? [] : [value];
  const rankNames = asArray(body.rankNames).map((v: any) => String(v || '').trim().slice(0, 60));
  const rankRoleIds = asArray(body.rankRoleIds).map((v: any) => String(v || '').trim());
  const ranks = rankNames.map((name: string, position: number) => ({ name, roleId: rankRoleIds[position] || '', position })).filter((rank: any) => rank.name || rank.roleId);
  const validRanks = ranks.length <= 20 && ranks.every((rank: any) => rank.name && /^\d{17,20}$/.test(rank.roleId)) && new Set(ranks.map((rank: any) => rank.roleId)).size === ranks.length;
  if (!validRanks) return res.status(400).send('Check the staff rank list: every row needs a name and a different Discord role, with no more than 20 ranks.');
  const roleId = (key: string) => String(body[key] || '').trim() || null;
  const channelId = (key: string) => String(body[key] || '').trim() || null;
  for (const key of ['highStaffRoleId', 'staffRoleId', 'spawnerRoleId', 'ticketManagerRoleId']) {
    if (roleId(key) && !/^\d{17,20}$/.test(roleId(key)!)) return res.status(400).send('Invalid role selection.');
  }
  for (const key of ['welcomeChannelId', 'staffLogChannelId', 'staffCheckChannelId']) {
    if (channelId(key) && !/^\d{17,20}$/.test(channelId(key)!)) return res.status(400).send('Invalid channel selection.');
  }
  const welcomeEmbed = JSON.stringify({
    title: String(body.welcomeTitle || '').slice(0, 256),
    description: String(body.welcomeDescription || '').slice(0, 4000),
    color: /^#[0-9a-fA-F]{6}$/.test(body.welcomeColor || '') ? body.welcomeColor : '#e53935',
  });
  const existingGuild = await prisma.guild.findUnique({ where: { id: guildId } });
  let dashboardConfig: any = {};
  try { dashboardConfig = JSON.parse(existingGuild?.dashboardConfig || '{}'); } catch {}
  dashboardConfig.staffRoleId = roleId('staffRoleId');
  dashboardConfig.spawnerRoleId = roleId('spawnerRoleId');
  dashboardConfig.ticketManagerRoleId = roleId('ticketManagerRoleId');
  await prisma.guild.upsert({
    where: { id: guildId },
    update: { welcomeChannelId: channelId('welcomeChannelId'), dashboardConfig: JSON.stringify(dashboardConfig) },
    create: { id: guildId, name: 'Unknown', welcomeChannelId: channelId('welcomeChannelId'), dashboardConfig: JSON.stringify(dashboardConfig) },
  });
  await prisma.guildSettings.upsert({
    where: { guildId },
    update: {
      welcomeMessage: String(body.welcomeMessage || '').slice(0, 2000),
      welcomeEmbed,
      staffHierarchy: JSON.stringify(ranks),
      highStaffRoleId: roleId('highStaffRoleId'),
      staffRoleId: roleId('staffRoleId'),
      staffLogChannelId: channelId('staffLogChannelId'),
      staffCheckChannelId: channelId('staffCheckChannelId'),
      staffChecksEnabled: body.staffChecksEnabled === 'true',
      staffCheckIntervalHours: int(body.staffCheckIntervalHours, 24, 1, 720),
      staffCheckResponseMinutes: int(body.staffCheckResponseMinutes, 60, 5, 10080),
    },
    create: {
      guildId,
      staffHierarchy: JSON.stringify(ranks),
      welcomeMessage: String(body.welcomeMessage || '').slice(0, 2000),
      welcomeEmbed,
      highStaffRoleId: roleId('highStaffRoleId'),
      staffRoleId: roleId('staffRoleId'),
      staffLogChannelId: channelId('staffLogChannelId'),
      staffCheckChannelId: channelId('staffCheckChannelId'),
      staffChecksEnabled: body.staffChecksEnabled === 'true',
      staffCheckIntervalHours: int(body.staffCheckIntervalHours, 24, 1, 720),
      staffCheckResponseMinutes: int(body.staffCheckResponseMinutes, 60, 5, 10080),
    },
  });
  res.redirect(`/dashboard/${guildId}/staff?saved=1`);
});

app.get('/owner', ensureAuth, async (req: any, res) => {
  if (!isOwner(req.user.id)) return res.status(403).send('Owner only.');
  const guilds = await prisma.guild.findMany({ take: 100, orderBy: { updatedAt: 'desc' } });
  const totalGuilds = await prisma.guild.count();
  res.render('owner', { user: req.user, guilds, totalGuilds, uptime: process.uptime() });
});

const PORT = Number(process.env.SERVER_PORT || process.env.PORT || process.env.DASHBOARD_PORT || 3000);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Lighting Bot dashboard listening on port ${PORT}`);
});
}
