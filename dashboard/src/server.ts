import express from 'express';
import session from 'express-session';
import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import * as dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const app = express();
const prisma = new PrismaClient();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.DASHBOARD_SECRET || (() => { console.error('DASHBOARD_SECRET not set'); process.exit(1); return ''; })(),
  resave: false,
  saveUninitialized: false,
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
  const guild = await prisma.guild.findUnique({ where: { id: guildId }, include: { settings: true } });
  if (!guild) {
    await prisma.guild.create({ data: { id: guildId, name: 'Unknown' } });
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

const PORT = process.env.DASHBOARD_PORT || 3000;
app.listen(PORT, () => {
  console.log(`Dashboard running on http://localhost:${PORT}`);
});
