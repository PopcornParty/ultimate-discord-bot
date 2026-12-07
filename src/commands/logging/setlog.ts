import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setlog')
    .setDescription('Set the moderation log channel')
    .addChannelOption(o => o.setName('channel').setDescription('Log channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const channel = interaction.options.getChannel('channel', true);
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { modLogChannelId: channel.id },
      create: { id: interaction.guildId!, name: interaction.guild?.name, modLogChannelId: channel.id },
    });
    await interaction.reply({ content: `Mod log channel set to ${channel}.` });
  },
};
