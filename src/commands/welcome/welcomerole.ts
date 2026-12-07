import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('welcomerole')
    .setDescription('Set auto roles for new members (role IDs)')
    .addStringOption(o => o.setName('roles').setDescription('Role IDs comma-separated, or empty to clear').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const raw = interaction.options.getString('roles', true);
    const ids = raw.match(/\d{17,20}/g) || [];
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { autoRoles: JSON.stringify(ids) },
      create: { id: interaction.guildId!, name: interaction.guild?.name, autoRoles: JSON.stringify(ids) },
    });
    await interaction.reply({ content: ids.length ? `Auto roles set: ${ids.join(', ')}` : 'Auto roles cleared.' });
  },
};
