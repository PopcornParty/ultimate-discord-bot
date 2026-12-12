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
dotenv.config();
// This bot uses SQLite. Some hosting panels provide an empty or incompatible
// DATABASE_URL by default, so fall back to a local SQLite file when needed.
if (!process.env.DATABASE_URL?.startsWith('file:')) {
    console.warn('DATABASE_URL is missing or is not a SQLite file URL; using file:./dev.db');
    process.env.DATABASE_URL = 'file:./dev.db';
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
                'general', 'moderation', 'tickets', 'applications', 'roles',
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