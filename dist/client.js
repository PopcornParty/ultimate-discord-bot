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
exports.client = exports.UltimateClient = void 0;
const discord_js_1 = require("discord.js");
const client_1 = require("@prisma/client");
const dotenv = __importStar(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const url_1 = require("url");
dotenv.config();
// Keep live bot data outside tracked build artifacts so deployments and restarts
// cannot replace tickets, giveaway entries, or other server data with a CI database.
const dataDirectory = path_1.default.resolve(process.cwd(), 'data');
const persistentDatabasePath = path_1.default.join(dataDirectory, 'lightingbot.db');
const configuredDatabaseUrl = process.env.DATABASE_URL?.trim();
const isSqliteUrl = Boolean(configuredDatabaseUrl?.startsWith('file:') && configuredDatabaseUrl.slice('file:'.length).split('?')[0]);
const configuredSqlitePath = isSqliteUrl
    ? configuredDatabaseUrl.slice('file:'.length).split('?')[0]
    : '';
// Prisma resolves relative SQLite URLs from the prisma schema directory.
const resolvedConfiguredDatabasePath = isSqliteUrl
    ? path_1.default.isAbsolute(configuredSqlitePath)
        ? path_1.default.resolve(configuredSqlitePath)
        : path_1.default.resolve(process.cwd(), 'prisma', configuredSqlitePath)
    : null;
const trackedDatabasePath = path_1.default.resolve(process.cwd(), 'prisma', 'dev.db');
const pointsAtTrackedDatabase = Boolean(resolvedConfiguredDatabasePath && resolvedConfiguredDatabasePath === trackedDatabasePath);
const shouldUsePersistentDatabase = !isSqliteUrl || !path_1.default.isAbsolute(configuredSqlitePath) || pointsAtTrackedDatabase;
if (shouldUsePersistentDatabase) {
    fs_1.default.mkdirSync(dataDirectory, { recursive: true });
    const legacyDatabasePath = resolvedConfiguredDatabasePath || trackedDatabasePath;
    if (!fs_1.default.existsSync(persistentDatabasePath) && fs_1.default.existsSync(legacyDatabasePath)) {
        fs_1.default.copyFileSync(legacyDatabasePath, persistentDatabasePath);
        for (const suffix of ['-wal', '-shm']) {
            const companion = legacyDatabasePath + suffix;
            if (fs_1.default.existsSync(companion))
                fs_1.default.copyFileSync(companion, persistentDatabasePath + suffix);
        }
        console.warn(`Migrated existing SQLite data from ${legacyDatabasePath} to ${persistentDatabasePath}`);
    }
    process.env.DATABASE_URL = (0, url_1.pathToFileURL)(persistentDatabasePath).href;
    console.log(`Using persistent SQLite database: ${persistentDatabasePath}`);
}
class UltimateClient extends discord_js_1.Client {
    commands = new discord_js_1.Collection();
    prisma;
    constructor() {
        super({
            intents: [
                discord_js_1.GatewayIntentBits.Guilds,
                discord_js_1.GatewayIntentBits.GuildMembers,
                discord_js_1.GatewayIntentBits.GuildMessages,
                discord_js_1.GatewayIntentBits.MessageContent,
                discord_js_1.GatewayIntentBits.GuildModeration,
                discord_js_1.GatewayIntentBits.GuildMessageReactions,
                discord_js_1.GatewayIntentBits.DirectMessages,
            ],
            partials: [discord_js_1.Partials.Message, discord_js_1.Partials.Channel, discord_js_1.Partials.Reaction, discord_js_1.Partials.User, discord_js_1.Partials.GuildMember],
        });
        this.prisma = new client_1.PrismaClient();
    }
    async loadCommands() {
        const commandsPath = path_1.default.join(__dirname, 'commands');
        const categories = fs_1.default.readdirSync(commandsPath);
        for (const category of categories) {
            const allowed = new Set([
                'general', 'moderation', 'tickets', 'applications', 'roles', 'staff',
                'leveling', 'giveaways', 'suggestions', 'polls', 'info',
                'config', 'welcome', 'logging', 'fun', 'utility', 'dashboard'
            ]);
            if (!allowed.has(category))
                continue;
            const categoryPath = path_1.default.join(commandsPath, category);
            if (!fs_1.default.statSync(categoryPath).isDirectory())
                continue;
            const commandFiles = fs_1.default.readdirSync(categoryPath).filter(file => (file.endsWith('.ts') || file.endsWith('.js')) && !file.endsWith('.d.ts'));
            for (const file of commandFiles) {
                const filePath = path_1.default.join(categoryPath, file);
                const command = require(filePath).default || require(filePath);
                if (command.data && command.execute) {
                    this.commands.set(command.data.name, command);
                }
            }
        }
    }
    async loadEvents() {
        const eventsPath = path_1.default.join(__dirname, 'events');
        const eventFiles = fs_1.default.readdirSync(eventsPath).filter(file => (file.endsWith('.ts') || file.endsWith('.js')) && !file.endsWith('.d.ts'));
        for (const file of eventFiles) {
            const filePath = path_1.default.join(eventsPath, file);
            const event = require(filePath).default || require(filePath);
            if (event.once) {
                this.once(event.name, (...args) => event.execute(...args, this));
            }
            else {
                this.on(event.name, (...args) => event.execute(...args, this));
            }
        }
    }
    async deployCommands() {
        const commands = [];
        for (const command of this.commands.values()) {
            commands.push(command.data.toJSON());
        }
        const rest = new discord_js_1.REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
        try {
            if (commands.length > 100) {
                throw new Error(`Cannot deploy: ${commands.length} commands exceeds Discord's 100 global command limit. Reduce loaded commands or use guild-specific deployment.`);
            }
            console.log(`Deploying ${commands.length} application (/) commands...`);
            await rest.put(discord_js_1.Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
            console.log(`Successfully deployed ${commands.length} application (/) commands.`);
        }
        catch (error) {
            console.error(error);
            throw error;
        }
    }
}
exports.UltimateClient = UltimateClient;
exports.client = new UltimateClient();
//# sourceMappingURL=client.js.map