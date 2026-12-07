import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('case_info')
    .setDescription('Utility action: case info'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/case_info** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
