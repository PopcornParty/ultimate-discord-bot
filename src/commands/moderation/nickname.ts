import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('nickname')
    .setDescription('Change a member nickname')
    .addUserOption(o => o.setName('user').setDescription('The member').setRequired(true))
    .addStringOption(o => o.setName('nick').setDescription('New nickname (leave empty to reset)').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const member = interaction.options.getMember('user');
    const nick = interaction.options.getString('nick');

    if (!interaction.guild || !member || !('setNickname' in member)) {
      await interaction.reply({ content: 'Member not found in this server.', ephemeral: true });
      return;
    }

    try {
      await member.setNickname(nick);
      await interaction.reply({ content: `Nickname updated for ${member.user.tag}.`, ephemeral: true });
    } catch (err) {
      await interaction.reply({ content: 'Failed to change nickname. Check bot permissions and role hierarchy.', ephemeral: true });
    }
  },
};
