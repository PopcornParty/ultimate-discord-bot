import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } from 'discord.js';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig } from '../../systems/dashboard/config';

export default {
  data: new SlashCommandBuilder()
    .setName('applypanel')
    .setDescription('Post an application panel (owner only)')
    .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    if (!isOwner(interaction.user.id)) {
      await interaction.reply({ content: 'Only the bot owner can post application panels.', ephemeral: true });
      return;
    }
    const channel = interaction.options.getChannel('channel', true);
    if (!('send' in channel)) {
      await interaction.reply({ content: 'Invalid channel.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, interaction.guildId!);
    const forms = cfg.appForms || {};
    const options = Object.values(forms).filter(f => f.enabled).map(f => ({ label: f.title, value: f.type, description: f.description.slice(0, 100) }));
    if (options.length === 0) {
      await interaction.reply({ content: 'No application types enabled.', ephemeral: true });
      return;
    }
    const embed = new EmbedBuilder()
      .setTitle('Applications')
      .setDescription('Select an application type to begin.')
      .setColor(0xff0000);
    const menu = new StringSelectMenuBuilder().setCustomId('app_select_panel').setPlaceholder('Choose application').addOptions(options);
    const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
    await channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({ content: 'Application panel posted.', ephemeral: true });
  },
};
