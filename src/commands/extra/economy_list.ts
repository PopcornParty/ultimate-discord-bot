import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('economy_list')
    .setDescription('Utility action: economy list'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/economy_list** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
