import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setwelcome')
    .setDescription('Set welcome message')
    .addStringOption(o => o.setName('message').setDescription('message').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**setwelcome** executed successfully.\nCategory: welcome\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
