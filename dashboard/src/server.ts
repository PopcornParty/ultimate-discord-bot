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
  res.render('tickets', { user: req.user, guildId, panels, tickets });
});

app.get('/dashboard/:guildId/applications', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const forms = await prisma.applicationForm.findMany({ where: { guildId } });
  const apps = await prisma.application.findMany({ where: { guildId }, take: 50, orderBy: { createdAt: 'desc' } });
  res.render('applications', { user: req.user, guildId, forms, apps });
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
  try { welcome = JSON.parse(settings?.welcomeEmbed || '{}'); } catch {}
  res.render('staff', { user: req.user, guildId, guild, settings, welcome, saved: req.query.saved === '1' });
});

app.post('/dashboard/:guildId/staff', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const body = req.body;
  const int = (value: any, fallback: number, min: number, max: number) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const welcomeEmbed = JSON.stringify({
    title: String(body.welcomeTitle || '').slice(0, 256),
    description: String(body.welcomeDescription || '').slice(0, 4000),
    color: /^#[0-9a-fA-F]{6}$/.test(body.welcomeColor || '') ? body.welcomeColor : '#e53935',
  });
  await prisma.guild.upsert({
    where: { id: guildId },
    update: { welcomeChannelId: String(body.welcomeChannelId || '').trim() || null },
    create: { id: guildId, name: 'Unknown', welcomeChannelId: String(body.welcomeChannelId || '').trim() || null },
  });
  await prisma.guildSettings.upsert({
    where: { guildId },
    update: {
      welcomeMessage: String(body.welcomeMessage || '').slice(0, 2000),
      welcomeEmbed,
      highStaffRoleId: String(body.highStaffRoleId || '').trim() || null,
      staffRoleId: String(body.staffRoleId || '').trim() || null,
      promotionRoleId: String(body.promotionRoleId || '').trim() || null,
      demotionRoleId: String(body.demotionRoleId || '').trim() || null,
      staffLogChannelId: String(body.staffLogChannelId || '').trim() || null,
      staffCheckChannelId: String(body.staffCheckChannelId || '').trim() || null,
      staffChecksEnabled: body.staffChecksEnabled === 'true',
      staffCheckIntervalHours: int(body.staffCheckIntervalHours, 24, 1, 720),
      staffCheckResponseMinutes: int(body.staffCheckResponseMinutes, 60, 5, 10080),
    },
    create: {
      guildId,
      welcomeMessage: String(body.welcomeMessage || '').slice(0, 2000),
      welcomeEmbed,
      highStaffRoleId: String(body.highStaffRoleId || '').trim() || null,
      staffRoleId: String(body.staffRoleId || '').trim() || null,
      promotionRoleId: String(body.promotionRoleId || '').trim() || null,
      demotionRoleId: String(body.demotionRoleId || '').trim() || null,
      staffLogChannelId: String(body.staffLogChannelId || '').trim() || null,
      staffCheckChannelId: String(body.staffCheckChannelId || '').trim() || null,
      staffChecksEnabled: body.staffChecksEnabled === 'true',
      staffCheckIntervalHours: int(body.staffCheckIntervalHours, 24, 1, 720),
      staffCheckResponseMinutes: int(body.staffCheckResponseMinutes, 60, 5, 10080),
    },
  });
  res.redirect(`/dashboard/${guildId}/staff?saved=1`);
});

app.get('/dashboard/:guildId/staff', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const [guild, settings] = await Promise.all([
    prisma.guild.findUnique({ where: { id: guildId } }),
    prisma.guildSettings.findUnique({ where: { guildId } }),
  ]);
  res.render('staff', { user: req.user, guildId, guild, settings });
});

app.post('/dashboard/:guildId/staff', ensureGuildAccess, async (req: any, res) => {
  const { guildId } = req.params;
  const body = req.body;
  const hours = Math.min(720, Math.max(1, Number(body.staffCheckIntervalHours) || 24));
  const minutes = Math.min(1440, Math.max(5, Number(body.staffCheckResponseMinutes) || 60));
  await prisma.guild.upsert({
    where: { id: guildId }, update: { welcomeChannelId: body.welcomeChannelId || null },
    create: { id: guildId, name: 'Unknown', welcomeChannelId: body.welcomeChannelId || null },
  });
  await prisma.guildSettings.upsert({
    where: { guildId },
    update: {
      welcomeMessage: body.welcomeMessage || null,
      highStaffRoleId: body.highStaffRoleId || null,
      staffRoleId: body.staffRoleId || null,
      promotionRoleId: body.promotionRoleId || null,
      demotionRoleId: body.demotionRoleId || null,
      staffLogChannelId: body.staffLogChannelId || null,
      staffCheckChannelId: body.staffCheckChannelId || null,
      staffCheckIntervalHours: hours,
      staffCheckResponseMinutes: minutes,
      staffChecksEnabled: body.staffChecksEnabled === 'on',
    },
    create: {
      guildId, welcomeMessage: body.welcomeMessage || null,
      highStaffRoleId: body.highStaffRoleId || null, staffRoleId: body.staffRoleId || null,
      promotionRoleId: body.promotionRoleId || null, demotionRoleId: body.demotionRoleId || null,
      staffLogChannelId: body.staffLogChannelId || null, staffCheckChannelId: body.staffCheckChannelId || null,
      staffCheckIntervalHours: hours, staffCheckResponseMinutes: minutes,
      staffChecksEnabled: body.staffChecksEnabled === 'on',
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

const PORT = Number(process.env.SERVER_PORT || process.env.DASHBOARD_PORT || 3000);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Lighting Bot dashboard listening on port ${PORT}`);
});
}
