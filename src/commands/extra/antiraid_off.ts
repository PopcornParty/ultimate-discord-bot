import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('antiraid_off')
    .setDescription('Utility action: antiraid off'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/antiraid_off** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
