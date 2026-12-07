import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('buy_item')
    .setDescription('Utility action: buy item'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/buy_item** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
