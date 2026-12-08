import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } from 'discord.js';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig } from '../../systems/dashboard/config';

export default {
  data: new SlashCommandBuilder()
    .setName('dashboard')
    .setDescription('Owner-only bot dashboard'),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    if (!isOwner(interaction.user.id)) {
      await interaction.reply({ content: 'Only the bot owner can use the dashboard.', ephemeral: true });
      return;
    }
    if (!interaction.guild) {
      await interaction.reply({ content: 'Use this in a server.', ephemeral: true });
      return;
    }

    const cfg = await getDashboardConfig(client, interaction.guildId!);
    const embed = new EmbedBuilder()
      .setTitle(`Dashboard — ${interaction.guild.name}`)
      .setDescription('Owner-only configuration. Select a section below.')
      .addFields(
        { name: 'Staff Role', value: cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : 'Not set', inline: true },
        { name: 'Spawner Team', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not set', inline: true },
        { name: 'Ticket Log', value: cfg.ticketLogChannelId ? `<#${cfg.ticketLogChannelId}>` : 'Not set', inline: true },
        { name: 'App Review Channel', value: cfg.appReviewChannelId ? `<#${cfg.appReviewChannelId}>` : 'Not set', inline: true },
      )
      .setColor(0xff0000);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('dash_overview').setLabel('Overview').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('dash_tickets').setLabel('Tickets').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('dash_roles').setLabel('Roles').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('dash_apps').setLabel('Applications').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('dash_logs').setLabel('Logs').setStyle(ButtonStyle.Secondary),
    );

    const select = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('dash_section')
        .setPlaceholder('More sections...')
        .addOptions(
          { label: 'Ticket Categories', value: 'categories' },
          { label: 'Staff Roles', value: 'staffroles' },
          { label: 'Spawner Team', value: 'spawner' },
          { label: 'Application Review', value: 'appreview' },
          { label: 'Logs & Transcripts', value: 'logs' },\n          { label: 'Application Form Builder', value: 'forms' },
        ),
    );

    await interaction.reply({ embeds: [embed], components: [row, select], ephemeral: true });
  },
};
