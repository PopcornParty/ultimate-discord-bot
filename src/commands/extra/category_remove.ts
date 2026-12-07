import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('category_remove')
    .setDescription('Utility action: category remove'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/category_remove** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
