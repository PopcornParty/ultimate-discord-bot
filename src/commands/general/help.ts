import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show available commands and categories')
    .addStringOption(option =>
      option.setName('category')
        .setDescription('Command category')
        .setRequired(false)
        .addChoices(
          { name: 'General', value: 'general' },
          { name: 'Moderation', value: 'moderation' },
          { name: 'Tickets', value: 'tickets' },
          { name: 'Applications', value: 'applications' },
          { name: 'Roles', value: 'roles' },
        )),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const category = interaction.options.getString('category');
    const embed = new EmbedBuilder()
      .setTitle('Ultimate Discord Bot - Help')
      .setDescription('Use `/help <category>` for specific commands.\n\n**Categories:** General, Moderation, Tickets, Applications, Roles, Automation, Logging, Welcome, Leveling, Economy, Giveaways, Suggestions, Polls, Embeds, Info, Staff, Utility, Fun, Security, AutoMod, Voice, Config, Stats, Custom')
      .setColor(0xff0000)
      .setFooter({ text: `Total commands loaded: ${client.commands.size}` });

    if (category) {
      const cmds = Array.from(client.commands.values())
        .filter(c => c.data.name.startsWith(category) || c.category === category)
        .map(c => `**/${c.data.name}** - ${c.data.description}`);
      embed.setDescription(cmds.length ? cmds.join('\n') : 'No commands in this category yet.');
    }

    await interaction.reply({ embeds: [embed] });
  },
};
