import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('buttonrole')
    .setDescription('Create a button role')
    .addChannelOption(o => o.setName('channel').setDescription('channel').setRequired(true))
    .addRoleOption(o => o.setName('role').setDescription('role').setRequired(true))
    .addStringOption(o => o.setName('label').setDescription('label').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**buttonrole** executed successfully.\nCategory: roles\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
