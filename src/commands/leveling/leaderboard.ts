import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Show the XP leaderboard'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const rows = await client.prisma.level.findMany({
      where: { guildId: interaction.guildId! },
      orderBy: [{ level: 'desc' }, { xp: 'desc' }],
      take: 10,
    });
    const lines = rows.map((r, i) => `**${i + 1}.** <@${r.userId}> — Level ${r.level} (${r.xp} XP)`);
    const embed = new EmbedBuilder()
      .setTitle('Leaderboard')
      .setDescription(lines.join('\n') || 'No data yet.')
      .setColor(0xff0000);
    await interaction.reply({ embeds: [embed] });
  },
};
