import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setgoodbye')
    .setDescription('Set the goodbye channel')
    .addChannelOption(o => o.setName('channel').setDescription('Goodbye channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const channel = interaction.options.getChannel('channel', true);
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { goodbyeChannelId: channel.id },
      create: { id: interaction.guildId!, name: interaction.guild?.name, goodbyeChannelId: channel.id },
    });
    await interaction.reply({ content: `Goodbye channel set to ${channel}.` });
  },
};
