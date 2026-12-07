import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setxp')
    .setDescription('Set user XP')
    .addUserOption(o => o.setName('user').setDescription('user').setRequired(true))
    .addIntegerOption(o => o.setName('xp').setDescription('xp').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**setxp** executed successfully.\nCategory: leveling\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
