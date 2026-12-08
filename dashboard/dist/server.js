"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const express_session_1 = __importDefault(require("express-session"));
const passport_1 = __importDefault(require("passport"));
const passport_discord_1 = require("passport-discord");
const dotenv = __importStar(require("dotenv"));
const path_1 = __importDefault(require("path"));
const client_1 = require("@prisma/client");
const PERMANENT_OWNER_ID = '1438172505423478916';
function isOwner(userId) { return userId === PERMANENT_OWNER_ID; }
dotenv.config({ path: path_1.default.join(__dirname, '../../.env') });
if (!process.env.DASHBOARD_SECRET || !process.env.CLIENT_ID || !process.env.CLIENT_SECRET || !process.env.REDIRECT_URI) {
    console.warn('Dashboard is disabled until DASHBOARD_SECRET, CLIENT_ID, CLIENT_SECRET and REDIRECT_URI are configured.');
}
else {
    const app = (0, express_1.default)();
    app.set('trust proxy', 1); // Bot-Hosting terminates HTTPS at its edge proxy.
    const prisma = new client_1.PrismaClient();
    app.set('view engine', 'ejs');
    app.set('views', path_1.default.join(__dirname, '../views'));
    app.use(express_1.default.static(path_1.default.join(__dirname, '../public')));
    app.use(express_1.default.json());
    app.use(express_1.default.urlencoded({ extended: true }));
    app.use((0, express_session_1.default)({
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
    app.use(passport_1.default.initialize());
    app.use(passport_1.default.session());
    passport_1.default.serializeUser((user, done) => done(null, user));
    passport_1.default.deserializeUser((obj, done) => done(null, obj));
    passport_1.default.use(new passport_discord_1.Strategy({
        clientID: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET,
        callbackURL: process.env.REDIRECT_URI,
        scope: ['identify', 'guilds'],
    }, (accessToken, refreshToken, profile, done) => {
        process.nextTick(() => done(null, profile));
    }));
    app.get('/auth/discord', passport_1.default.authenticate('discord'));
    app.get('/auth/callback', passport_1.default.authenticate('discord', { failureRedirect: '/' }), (req, res) => {
        res.redirect('/dashboard');
    });
    app.get('/logout', (req, res) => {
        req.logout(() => res.redirect('/'));
    });
    function ensureAuth(req, res, next) {
        if (req.isAuthenticated())
            return next();
        res.redirect('/');
    }
    function ensureGuildAccess(req, res, next) {
        if (!req.isAuthenticated())
            return res.redirect('/');
        if (isOwner(req.user.id))
            return next();
        const guildId = req.params.guildId;
        const guilds = req.user?.guilds || [];
        const hasAccess = guilds.some((g) => g.id === guildId && (g.permissions & 0x8));
        if (!hasAccess) {
            return res.status(403).send('You do not have administrator access to this server.');
        }
        next();
    }
    app.get('/', (req, res) => {
        res.render('index', { user: req.user });
    });
    app.get('/dashboard', ensureAuth, async (req, res) => {
        const guilds = req.user.guilds || [];
        res.render('dashboard', { user: req.user, guilds });
    });
    app.get('/dashboard/:guildId', ensureGuildAccess, async (req, res) => {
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
    app.get('/dashboard/:guildId/tickets', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const panels = await prisma.ticketPanel.findMany({ where: { guildId } });
        const tickets = await prisma.ticket.findMany({ where: { guildId }, take: 50, orderBy: { createdAt: 'desc' } });
        res.render('tickets', { user: req.user, guildId, panels, tickets });
    });
    app.get('/dashboard/:guildId/applications', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const forms = await prisma.applicationForm.findMany({ where: { guildId } });
        const apps = await prisma.application.findMany({ where: { guildId }, take: 50, orderBy: { createdAt: 'desc' } });
        res.render('applications', { user: req.user, guildId, forms, apps });
    });
    app.get('/dashboard/:guildId/roles', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const guild = await prisma.guild.findUnique({ where: { id: guildId } });
        res.render('roles', { user: req.user, guildId, guild });
    });
    app.get('/dashboard/:guildId/automation', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const rules = await prisma.automation.findMany({ where: { guildId } });
        res.render('automation', { user: req.user, guildId, rules });
    });
    app.get('/dashboard/:guildId/moderation', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const settings = await prisma.guildSettings.findUnique({ where: { guildId } });
        res.render('moderation', { user: req.user, guildId, settings });
    });
    app.get('/dashboard/:guildId/identity', ensureGuildAccess, async (req, res) => {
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
    app.post('/dashboard/:guildId/identity', ensureGuildAccess, async (req, res) => {
        const { guildId } = req.params;
        const { botNickname, botAvatarUrl, reset } = req.body;
        await prisma.guild.upsert({
            where: { id: guildId },
            update: {},
            create: { id: guildId, name: 'Unknown' },
        });
        let nickname = null;
        let avatarUrl = null;
        let error = null;
        if (reset) {
            await prisma.guild.update({
                where: { id: guildId },
                data: { botNickname: null, botAvatarUrl: null },
            });
        }
        else {
            nickname = (botNickname || '').trim() || null;
            avatarUrl = (botAvatarUrl || '').trim() || null;
            if (avatarUrl) {
                try {
                    const u = new URL(avatarUrl);
                    if (!['http:', 'https:'].includes(u.protocol)) {
                        error = 'Avatar URL must use http or https.';
                        avatarUrl = null;
                    }
                }
                catch {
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
                const resp = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${process.env.CLIENT_ID}`, {
                    method: 'PATCH',
                    headers: {
                        Authorization: `Bot ${process.env.DISCORD_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ nick: nickValue }),
                });
                discordApplied = resp.ok;
                if (!resp.ok) {
                    console.error('Discord nickname update failed:', resp.status, await resp.text());
                }
            }
            catch (err) {
                console.error('Failed to call Discord API for nickname:', err);
            }
        }
        const qs = new URLSearchParams();
        if (error)
            qs.set('error', error);
        else
            qs.set('saved', '1');
        if (discordApplied)
            qs.set('applied', '1');
        res.redirect(`/dashboard/${guildId}/identity?${qs.toString()}`);
    });
    app.get('/owner', ensureAuth, async (req, res) => {
        if (!isOwner(req.user.id))
            return res.status(403).send('Owner only.');
        const guilds = await prisma.guild.findMany({ take: 100, orderBy: { updatedAt: 'desc' } });
        const totalGuilds = await prisma.guild.count();
        res.render('owner', { user: req.user, guilds, totalGuilds, uptime: process.uptime() });
    });
    const PORT = Number(process.env.SERVER_PORT || process.env.DASHBOARD_PORT || 3000);
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Lighting Bot dashboard listening on port ${PORT}`);
    });
}
