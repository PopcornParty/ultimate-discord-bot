import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show Lighting Bot commands and how to configure it')
    .addStringOption(option =>
      option.setName('category')
        .setDescription('Filter commands by category')
        .setRequired(false)
        .addChoices(
          { name: 'General', value: 'general' },
          { name: 'Moderation', value: 'moderation' },
          { name: 'Tickets', value: 'tickets' },
          { name: 'Applications', value: 'applications' },
          { name: 'Roles', value: 'roles' },
          { name: 'Config', value: 'config' },
        )),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const category = interaction.options.getString('category');
    const commands = Array.from(client.commands.values())
      .filter(command => !category || command.data.name === category || command.data.name.startsWith(`${category}-`) || command.category === category)
      .sort((a, b) => a.data.name.localeCompare(b.data.name));

    const embed = new EmbedBuilder()
      .setTitle('Lighting Bot — Help')
      .setDescription(category
        ? (commands.map(command => `**/${command.data.name}** — ${command.data.description}`).join('\n') || 'No commands found in this category.')
        : 'Here are the commands currently available.\n\n**Quick start**\n• `/dashboard` — open server settings\n• `/help` — show this guide\n\nIn `/dashboard`, choose **Bot Identity** to set a server-specific bot name and avatar.')
      .addFields({ name: 'Commands loaded', value: String(client.commands.size), inline: true })
      .setColor(0xff3b30)
      .setFooter({ text: 'Server settings require Manage Server permission.' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
