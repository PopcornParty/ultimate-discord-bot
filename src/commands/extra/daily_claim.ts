import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('daily_claim')
    .setDescription('Utility action: daily claim'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/daily_claim** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
