import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';
import { getDashboardConfig, saveDashboardConfig } from '../../systems/dashboard/config';

export default {
  data: new SlashCommandBuilder()
    .setName('addstaff')
    .setDescription('Set the server-wide Staff role used by Lighting Bot')
    .addRoleOption(o => o.setName('role').setDescription('The server Staff role').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    if (!interaction.guildId || !interaction.guild) return;
    const role = interaction.options.getRole('role', true);
    if (role.id === interaction.guild.roles.everyone.id || role.managed) {
      await interaction.reply({ content: 'Choose a normal server role, not @everyone or an integration-managed role.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, interaction.guildId);
    cfg.staffRoleId = role.id;
    await saveDashboardConfig(client, interaction.guildId, cfg);
    await client.prisma.guildSettings.upsert({
      where: { guildId: interaction.guildId },
      update: { staffRoleId: role.id },
      create: { guildId: interaction.guildId, staffRoleId: role.id },
    });
    await interaction.reply({ content: `Lighting Bot Staff role set to <@&${role.id}>. It is now used by ticket access and staff activity tools.`, ephemeral: true, allowedMentions: { parse: [] } });
  },
};
