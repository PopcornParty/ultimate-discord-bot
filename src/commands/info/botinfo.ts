import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('botinfo')
    .setDescription('Show bot information'),

  async execute(interaction: ChatInputCommandInteraction) {
    const client = interaction.client;
    await interaction.reply({
      content: `**Ultimate Discord Bot**\nServers: ${client.guilds.cache.size}\nUsers: ${client.users.cache.size}\nUptime: ${Math.floor(client.uptime! / 60000)} minutes\nPing: ${client.ws.ping}ms`,
    });
  },
};
