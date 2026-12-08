import { Events } from 'discord.js';
import { UltimateClient } from '../client';
import { applyGuildIdentity } from '../utils/identity';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: UltimateClient) {
    console.log(`Logged in as ${client.user?.tag}!`);
    console.log(`Serving ${client.guilds.cache.size} guilds`);\n\n
    const runStaffChecks = async () => {
      for (const guild of client.guilds.cache.values()) {
        try {
          const cfg = await client.prisma.guildSettings.findUnique({ where: { guildId: guild.id } });
          if (!cfg?.staffChecksEnabled || !cfg.staffRoleId || !cfg.staffCheckChannelId) continue;
          const channel = await guild.channels.fetch(cfg.staffCheckChannelId);
          if (!channel?.isTextBased() || !('send' in channel)) continue;
          const pending = await client.prisma.staffCheck.findFirst({ where: { guildId: guild.id }, orderBy: { createdAt: 'desc' } });
          if (pending && pending.dueAt.getTime() <= Date.now()) {
            const acked: string[] = JSON.parse(pending.completed || '[]');
            const members = await guild.members.fetch();
            for (const member of members.values()) {
              if (member.user.bot || !member.roles.cache.has(cfg.staffRoleId) || acked.includes(member.id)) continue;
              const strike = await client.prisma.staffStrike.create({ data: { guildId: guild.id, userId: member.id, moderatorId: client.user!.id, reason: 'Missed the staff activity check' } });
              const count = await client.prisma.staffStrike.count({ where: { guildId: guild.id, userId: member.id, active: true } });
              if (count >= 3) {
                await member.roles.remove(cfg.staffRoleId, 'Three staff strikes');
                if (cfg.demotionRoleId) await member.roles.add(cfg.demotionRoleId, 'Three staff strikes').catch(() => null);
              }
              if (cfg.staffLogChannelId) {
                const log = await guild.channels.fetch(cfg.staffLogChannelId);
                if (log?.isTextBased()) await log.send({ content: `⚠️ <@${member.id}> missed a staff check and received strike **${count}/3**.${count >= 3 ? ' Automatically demoted.' : ''}` });
              }
            }
            await client.prisma.staffCheck.update({ where: { id: pending.id }, data: { resolved: true } });
          }
          const last = await client.prisma.staffCheck.findFirst({ where: { guildId: guild.id }, orderBy: { createdAt: 'desc' } });
          const intervalMs = Math.max(1, cfg.staffCheckIntervalHours) * 60 * 60 * 1000;
          if (!last || Date.now() - last.createdAt.getTime() >= intervalMs) {
            const dueAt = new Date(Date.now() + Math.max(5, cfg.staffCheckResponseMinutes) * 60 * 1000);
            const msg = await (channel as any).send({ content: `📋 **Staff activity check**\nAll staff: please acknowledge within ${Math.max(5, cfg.staffCheckResponseMinutes)} minutes. Missing the check may result in a strike.`, components: [{ type: 1, components: [{ type: 2, style: 3, label: 'I am active', custom_id: 'staff_ack_pending' }] }] });
            const check = await client.prisma.staffCheck.create({ data: { guildId: guild.id, channelId: channel.id, messageId: msg.id, dueAt } });
            await msg.edit({ components: [{ type: 1, components: [{ type: 2, style: 3, label: 'I am active', custom_id: 'staff_ack_' + check.id }] }] });
          }
        } catch (error) { console.error('Staff activity check failed for ' + guild.id, error); }
      }
    };
    setInterval(() => void runStaffChecks(), 60_000);
    await runStaffChecks();
\n    // End expired giveaways even when nobody runs /end.\n    const processGiveaways = async () => {\n      const due = await client.prisma.giveaway.findMany({ where: { ended: false, endsAt: { lte: new Date() } } });\n      for (const giveaway of due) {\n        try {\n          const entries: string[] = JSON.parse(giveaway.entries || '[]');\n          const winners = [...entries].sort(() => Math.random() - 0.5).slice(0, Math.min(giveaway.winners, entries.length));\n          await client.prisma.giveaway.updateMany({ where: { id: giveaway.id, ended: false }, data: { ended: true } });\n          const channel = await client.channels.fetch(giveaway.channelId);\n          if (channel?.isTextBased() && 'messages' in channel) {\n            const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);\n            if (message) {\n              const { EmbedBuilder } = await import('discord.js');\n              const embed = EmbedBuilder.from(message.embeds[0] ?? new EmbedBuilder()).setTitle('🎉 Giveaway ended').setDescription(`**Prize:** ${giveaway.prize}\\n**Entries:** ${entries.length}\\n**Winners:** ${winners.length ? winners.map(u => '<@' + u + '>').join(', ') : 'No valid entries'}`).setColor(0x808080);\n              await message.edit({ embeds: [embed], components: [] });\n            }\n            if (winners.length) await channel.send({ content: `🎉 Giveaway winner(s) for **${giveaway.prize}**: ${winners.map(u => '<@' + u + '>').join(', ')}`, allowedMentions: { users: winners } });\n          }\n        } catch (error) { console.error(`Failed to finish giveaway ${giveaway.id}:`, error); }\n      }\n    };\n    await processGiveaways();\n    setInterval(() => void processGiveaways(), 30_000);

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
