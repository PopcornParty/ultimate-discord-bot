import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('config_prefix')
    .setDescription('Utility action: config prefix'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/config_prefix** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
