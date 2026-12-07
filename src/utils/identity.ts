import { GuildMember } from 'discord.js';
import { UltimateClient } from '../client';

export async function applyGuildIdentity(client: UltimateClient, guildId: string, me: GuildMember | null) {
  if (!me) return;
  const guild = await client.prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild) return;

  try {
    if (guild.botNickname) {
      await me.setNickname(guild.botNickname);
    }
  } catch (err) {
    console.error(`Failed to apply identity in ${guildId}:`, err);
  }
}
