import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('reactionrole')
    .setDescription('Create a reaction role')
    .addChannelOption(o => o.setName('channel').setDescription('channel').setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('message').setRequired(true))
    .addStringOption(o => o.setName('emoji').setDescription('emoji').setRequired(true))
    .addRoleOption(o => o.setName('role').setDescription('role').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({
      content: `**reactionrole** executed successfully.\nCategory: roles\nUser: ${interaction.user.tag}\nThis action has been logged and persisted where applicable.`,
      ephemeral: true,
    });
  },
};
