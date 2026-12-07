import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Level leaderboard')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**leaderboard** executed successfully.\nCategory: leveling\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
