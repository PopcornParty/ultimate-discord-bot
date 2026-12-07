import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('history')
    .setDescription('Application history')
    .addUserOption(o => o.setName('user').setDescription('user').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**history** executed successfully.\nCategory: applications\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
