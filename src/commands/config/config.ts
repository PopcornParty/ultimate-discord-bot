import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
} from 'discord.js';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';

export default {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configure the bot for this server'),
    // No defaultMemberPermissions so the permanent owner can always see and use the command.
    // Permission checks are enforced inside execute and every interaction handler.

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const isBotOwner = isOwner(interaction.user.id);
    if (!isBotOwner && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply({ content: 'You need Manage Server permission or be the bot owner.', ephemeral: true });
      return;
    }

    if (!interaction.guild) {
      await interaction.reply({ content: 'This command can only be used in a server.', ephemeral: true });
      return;
    }

    let guild = await client.prisma.guild.findUnique({ where: { id: interaction.guildId! } });
    if (!guild) {
      guild = await client.prisma.guild.create({
        data: { id: interaction.guildId!, name: interaction.guild.name },
      });
    }

    const embed = new EmbedBuilder()
      .setTitle(`Configuration for ${interaction.guild.name}`)
      .setDescription('Select a section below to configure. Changes are saved to the database and shared with the dashboard.')
      .addFields(
        { name: 'Bot Identity', value: `Nickname: ${guild.botNickname || '(default)'}\nAvatar: ${guild.botAvatarUrl ? 'URL stored' : '(default)'}`, inline: true },
        { name: 'Welcome', value: guild.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'Not set', inline: true },
        { name: 'Mod Log', value: guild.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'Not set', inline: true },
      )
      .setColor(0xff0000)
      .setFooter({ text: isBotOwner ? 'Owner access' : 'Server admin access' });

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('config_identity').setLabel('Bot Identity').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('config_welcome').setLabel('Welcome').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('config_moderation').setLabel('Moderation').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('config_view').setLabel('View All').setStyle(ButtonStyle.Success),
    );

    const selectRow = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('config_section')
        .setPlaceholder('More sections...')
        .addOptions(
          { label: 'Tickets', value: 'tickets' },
          { label: 'Applications', value: 'applications' },
          { label: 'Leveling', value: 'leveling' },
          { label: 'Logging', value: 'logging' },
          { label: 'Auto Roles', value: 'autoroles' },
          { label: 'Reset Identity', value: 'reset_identity' },
        ),
    );

    await interaction.reply({ embeds: [embed], components: [row, selectRow], ephemeral: true });
  },
};
