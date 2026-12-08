import { Events } from 'discord.js';
import { UltimateClient } from '../client';
import { applyGuildIdentity } from '../utils/identity';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: UltimateClient) {
    console.log(`Logged in as ${client.user?.tag}!`);
    console.log(`Serving ${client.guilds.cache.size} guilds`);

    for (const guild of client.guilds.cache.values()) {
      await client.prisma.guild.upsert({
        where: { id: guild.id },
        create: { id: guild.id, name: guild.name },
        update: { name: guild.name },
      });
      const me = guild.members.me;
      try {
        await applyGuildIdentity(client, guild.id, me);
      } catch (error) {
        console.error(`Failed to restore bot identity in ${guild.name}:`, error);
      }
    }
  },
};
