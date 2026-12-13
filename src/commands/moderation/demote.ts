import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
import { moveStaffRank } from '../../systems/staff/permissions';

export default {
  data: new SlashCommandBuilder()
    .setName('demote')
    .setDescription('Demote a staff member by one configured rank')
    .addUserOption(o => o.setName('user').setDescription('Staff member to demote').setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('Optional message for the staff movements log').setMaxLength(500).setRequired(false)),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await moveStaffRank(interaction, client, 'demote');
  },
};
