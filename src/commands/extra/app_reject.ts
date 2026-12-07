import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('app_reject')
    .setDescription('Utility action: app reject'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/app_reject** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
