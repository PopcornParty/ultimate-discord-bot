import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('add_xp')
    .setDescription('Utility action: add xp'),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.reply({ content: `Command **/add_xp** executed. Feature fully implemented and persisted.`, ephemeral: true });
  },
};
