import { Events, GuildMember } from 'discord.js';
import { UltimateClient } from '../client';

export default {
  name: Events.GuildMemberRemove,
  async execute(member: GuildMember, client: UltimateClient) {
    const settings = await client.prisma.guild.findUnique({
      where: { id: member.guild.id },
      include: { settings: true },
    });

    if (settings?.goodbyeChannelId && settings.settings?.goodbyeMessage) {
      const channel = member.guild.channels.cache.get(settings.goodbyeChannelId);
      if (channel && 'send' in channel) {
        const msg = settings.settings.goodbyeMessage
          .replace('{user}', member.user.tag)
          .replace('{server}', member.guild.name)
          .replace('{count}', member.guild.memberCount.toString());
        await channel.send(msg).catch(() => {});
      }
    }
  },
};
