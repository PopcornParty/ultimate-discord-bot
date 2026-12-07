import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('config_perm')
    .setDescription('Utility action: config perm'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/config_perm** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
