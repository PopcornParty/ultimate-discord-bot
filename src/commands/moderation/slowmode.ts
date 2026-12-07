import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set slowmode on a channel')
    .addIntegerOption(opt => opt.setName('seconds').setDescription('Slowmode in seconds (0-21600)').setRequired(true).setMinValue(0).setMaxValue(21600))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction) {
    const seconds = interaction.options.getInteger('seconds', true);
    const channel = interaction.channel;
    if (channel && 'setRateLimitPerUser' in channel) {
      await channel.setRateLimitPerUser(seconds);
      await interaction.reply({ content: `Slowmode set to ${seconds} seconds.`, ephemeral: true });
    } else {
      await interaction.reply({ content: 'Cannot set slowmode here.', ephemeral: true });
    }
  },
};
