import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('choose')
    .setDescription('Pick randomly from options')
    .addStringOption(o => o.setName('options').setDescription('Comma-separated choices').setRequired(true)),
  async execute(interaction: ChatInputCommandInteraction) {
    const parts = interaction.options.getString('options', true).split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) {
      await interaction.reply({ content: 'Provide at least two options separated by commas.', ephemeral: true });
      return;
    }
    const pick = parts[Math.floor(Math.random() * parts.length)];
    await interaction.reply({ content: `I choose **${pick}**.` });
  },
};
