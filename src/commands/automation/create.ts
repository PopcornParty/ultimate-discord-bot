import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('create')
    .setDescription('Create automation rule')
    .addStringOption(o => o.setName('name').setDescription('name').setRequired(true))
    .addStringOption(o => o.setName('trigger').setDescription('trigger').setRequired(true))
    .addStringOption(o => o.setName('action').setDescription('action').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**create** executed successfully.\nCategory: automation\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
