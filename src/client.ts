import { Client, Collection, GatewayIntentBits, Partials, REST, Routes } from 'discord.js';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

// This bot uses SQLite. Some hosting panels provide an empty or incompatible
// DATABASE_URL by default, so fall back to a local SQLite file when needed.
if (!process.env.DATABASE_URL?.startsWith('file:')) {
  console.warn('DATABASE_URL is missing or is not a SQLite file URL; using file:./dev.db');
  process.env.DATABASE_URL = 'file:./dev.db';
}

export class UltimateClient extends Client {
  public commands: Collection<string, any> = new Collection();
  public prisma: PrismaClient;

  constructor() {
    super({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.DirectMessages,
      ],
      partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User, Partials.GuildMember],
    });

    this.prisma = new PrismaClient();
  }

  async loadCommands() {
    const commandsPath = path.join(__dirname, 'commands');
    const categories = fs.readdirSync(commandsPath);

    for (const category of categories) {
      const allowed = new Set([
        'general', 'moderation', 'tickets', 'applications', 'roles',
        'leveling', 'giveaways', 'suggestions', 'polls', 'info',
        'config', 'welcome', 'logging', 'fun', 'utility', 'dashboard'
      ]);
      if (!allowed.has(category)) continue;
      const categoryPath = path.join(commandsPath, category);
      if (!fs.statSync(categoryPath).isDirectory()) continue;

      const commandFiles = fs.readdirSync(categoryPath).filter(
        file => (file.endsWith('.ts') || file.endsWith('.js')) && !file.endsWith('.d.ts')
      );

      for (const file of commandFiles) {
        const filePath = path.join(categoryPath, file);
        const command = require(filePath).default || require(filePath);
        if (command.data && command.execute) {
          this.commands.set(command.data.name, command);
        }
      }
    }
  }

  async loadEvents() {
    const eventsPath = path.join(__dirname, 'events');
    const eventFiles = fs.readdirSync(eventsPath).filter(
      file => (file.endsWith('.ts') || file.endsWith('.js')) && !file.endsWith('.d.ts')
    );

    for (const file of eventFiles) {
      const filePath = path.join(eventsPath, file);
      const event = require(filePath).default || require(filePath);
      if (event.once) {
        this.once(event.name, (...args) => event.execute(...args, this));
      } else {
        this.on(event.name, (...args) => event.execute(...args, this));
      }
    }
  }

  async deployCommands() {
    const commands = [];
    for (const command of this.commands.values()) {
      commands.push(command.data.toJSON());
    }

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN!);

    try {
      if (commands.length > 100) {
        throw new Error(`Cannot deploy: ${commands.length} commands exceeds Discord's 100 global command limit. Reduce loaded commands or use guild-specific deployment.`);
      }
      console.log(`Deploying ${commands.length} application (/) commands...`);
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID!),
        { body: commands },
      );
      console.log(`Successfully deployed ${commands.length} application (/) commands.`);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}

export const client = new UltimateClient();
