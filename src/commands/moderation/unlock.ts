import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType, TextChannel } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Unlock a channel')
    .addChannelOption(o => o.setName('channel').setDescription('Channel to unlock').addChannelTypes(ChannelType.GuildText))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const channel = (interaction.options.getChannel('channel') || interaction.channel) as TextChannel;
    if (!channel || !('permissionOverwrites' in channel)) {
      await interaction.reply({ content: 'Cannot unlock this channel.', ephemeral: true });
      return;
    }
    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, { SendMessages: null });
    await interaction.reply({ content: `Unlocked ${channel}.` });
  },
};
