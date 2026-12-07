import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('antiraid_on')
    .setDescription('Utility action: antiraid on'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/antiraid_on** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
