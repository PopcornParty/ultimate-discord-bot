import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';
import { getStaffRanks } from '../../systems/staff/permissions';

export default {
  data: new SlashCommandBuilder()
    .setName('stafflist')
    .setDescription('Show the configured staff rank hierarchy')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    if (!interaction.guildId || !interaction.guild) return;
    const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId } });
    const ranks = getStaffRanks(settings?.staffHierarchy);
    if (!ranks.length) {
      await interaction.reply({ content: 'No staff hierarchy is configured yet. Open the dashboard → Welcome & Staff Controls and add ranks from lowest to highest.', ephemeral: true });
      return;
    }
    const lines = ranks.map((rank, index) => `**${index + 1}. ${rank.name}** — <@&${rank.roleId}>`);
    const embed = new EmbedBuilder()
      .setColor(0xe34b4b)
      .setTitle('Staff Rank Hierarchy')
      .setDescription(lines.join('\\n'))
      .setFooter({ text: 'Lowest rank first • Use /promote and /demote to move one rank at a time' });
    await interaction.reply({ embeds: [embed], ephemeral: true, allowedMentions: { parse: [] } });
  },
};
