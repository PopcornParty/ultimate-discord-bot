import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, ChannelType } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setwelcome')
    .setDescription('Set the welcome channel and optional message')
    .addChannelOption(o => o.setName('channel').setDescription('Welcome channel').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .addStringOption(o => o.setName('message').setDescription('Welcome message ({user} {server})'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const channel = interaction.options.getChannel('channel', true);
    const message = interaction.options.getString('message');
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { welcomeChannelId: channel.id },
      create: { id: interaction.guildId!, name: interaction.guild?.name, welcomeChannelId: channel.id },
    });
    if (message) {
      await client.prisma.guildSettings.upsert({
        where: { guildId: interaction.guildId! },
        update: { welcomeMessage: message },
        create: { guildId: interaction.guildId!, welcomeMessage: message },
      });
    }
    await interaction.reply({ content: `Welcome channel set to ${channel}.` });
  },
};
