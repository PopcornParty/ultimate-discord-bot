import express from 'express';
import session from 'express-session';
import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import * as dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import connectPgSimple from 'connect-pg-simple';

const PERMANENT_OWNER_ID = '1438172505423478916';
function isOwner(userId: string) { return userId === PERMANENT_OWNER_ID; }

dotenv.config({ path: path.join(process.cwd(), '.env') });

const required = ['DASHBOARD_SECRET', 'CLIENT_ID', 'CLIENT_SECRET', 'REDIRECT_URI', 'DATABASE_URL'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) throw new Error(`Missing dashboard environment variables: ${missing.join(', ')}`);

const app = express();
app.set('trust proxy', 1);
const prisma = new PrismaClient();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined });
const PgStore = connectPgSimple(session);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  store: new PgStore({ pool, tableName: 'dashboard_sessions', createTableIfMissing: true }),
  secret: process.env.DASHBOARD_SECRET!,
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
    guild = await prisma.guild.create({ data: { id: guildId, name: 'Unknown' } });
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

app.get('/owner', ensureAuth, async (req: any, res) => {
  if (!isOwner(req.user.id)) return res.status(403).send('Owner only.');
  const guilds = await prisma.guild.findMany({ take: 100, orderBy: { updatedAt: 'desc' } });
  const totalGuilds = await prisma.guild.count();
  res.render('owner', { user: req.user, guilds, totalGuilds, uptime: process.uptime() });
});

export default app;

if (!process.env.VERCEL) {
  const PORT = Number(process.env.SERVER_PORT || process.env.DASHBOARD_PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => console.log(`Lighting Bot dashboard listening on port ${PORT}`));
}
