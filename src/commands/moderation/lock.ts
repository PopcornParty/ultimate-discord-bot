import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType, TextChannel } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock a channel (deny Send Messages for @everyone)')
    .addChannelOption(o => o.setName('channel').setDescription('Channel to lock').addChannelTypes(ChannelType.GuildText))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const channel = (interaction.options.getChannel('channel') || interaction.channel) as TextChannel;
    if (!channel || !('permissionOverwrites' in channel)) {
      await interaction.reply({ content: 'Cannot lock this channel.', ephemeral: true });
      return;
    }
    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, { SendMessages: false });
    await interaction.reply({ content: `Locked ${channel}.` });
  },
};
