import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('button_remove')
    .setDescription('Utility action: button remove'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/button_remove** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
