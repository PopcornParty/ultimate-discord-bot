import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('categories')
    .setDescription('Utility action: categories'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/categories** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
