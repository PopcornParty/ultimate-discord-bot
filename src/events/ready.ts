import { Events } from 'discord.js';
import { UltimateClient } from '../client';
import { applyGuildIdentity } from '../utils/identity';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: UltimateClient) {
    console.log(`Logged in as ${client.user?.tag}!`);
    console.log(`Serving ${client.guilds.cache.size} guilds`);\n\n    // End expired giveaways even when nobody runs /end.\n    const processGiveaways = async () => {\n      const due = await client.prisma.giveaway.findMany({ where: { ended: false, endsAt: { lte: new Date() } } });\n      for (const giveaway of due) {\n        try {\n          const entries: string[] = JSON.parse(giveaway.entries || '[]');\n          const winners = [...entries].sort(() => Math.random() - 0.5).slice(0, Math.min(giveaway.winners, entries.length));\n          await client.prisma.giveaway.updateMany({ where: { id: giveaway.id, ended: false }, data: { ended: true } });\n          const channel = await client.channels.fetch(giveaway.channelId);\n          if (channel?.isTextBased() && 'messages' in channel) {\n            const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);\n            if (message) {\n              const { EmbedBuilder } = await import('discord.js');\n              const embed = EmbedBuilder.from(message.embeds[0] ?? new EmbedBuilder()).setTitle('🎉 Giveaway ended').setDescription(`**Prize:** ${giveaway.prize}\\n**Entries:** ${entries.length}\\n**Winners:** ${winners.length ? winners.map(u => '<@' + u + '>').join(', ') : 'No valid entries'}`).setColor(0x808080);\n              await message.edit({ embeds: [embed], components: [] });\n            }\n            if (winners.length) await channel.send({ content: `🎉 Giveaway winner(s) for **${giveaway.prize}**: ${winners.map(u => '<@' + u + '>').join(', ')}`, allowedMentions: { users: winners } });\n          }\n        } catch (error) { console.error(`Failed to finish giveaway ${giveaway.id}:`, error); }\n      }\n    };\n    await processGiveaways();\n    setInterval(() => void processGiveaways(), 30_000);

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
