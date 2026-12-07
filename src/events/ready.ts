import { Events } from 'discord.js';
import { UltimateClient } from '../client';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: UltimateClient) {
    console.log(`Logged in as ${client.user?.tag}!`);
    console.log(`Serving ${client.guilds.cache.size} guilds`);
  },
};
