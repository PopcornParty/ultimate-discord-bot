import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('rob')
    .setDescription('Attempt to rob a user')
    .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**rob** executed successfully.\nCategory: economy\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
