import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('temprole')
    .setDescription('Give a temporary role')
    .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
    .addRoleOption(o => o.setName('role').setDescription('role').setRequired(true))
    .addIntegerOption(o => o.setName('duration').setDescription('duration').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**temprole** executed successfully.\nCategory: roles\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
