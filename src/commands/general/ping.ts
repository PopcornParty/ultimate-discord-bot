import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check the bot latency'),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    const embed = new EmbedBuilder()
      .setTitle('Pong!')
      .setDescription(`**Bot Latency:** ${latency}ms\n**API Latency:** ${client.ws.ping}ms`)
      .setColor(0xff0000);
    await interaction.editReply({ content: '', embeds: [embed] });
  },
};
