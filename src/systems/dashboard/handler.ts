import {
  ButtonInteraction,
  StringSelectMenuInteraction,
  ModalSubmitInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  RoleSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
} from 'discord.js';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig, saveDashboardConfig } from './config';

function deny(interaction: any) {
  return interaction.reply({ content: 'Only the bot owner can use dashboard controls.', ephemeral: true });
}

export async function handleDashboardButton(interaction: ButtonInteraction, client: UltimateClient) {
  if (!isOwner(interaction.user.id)) return deny(interaction);
  const action = interaction.customId.replace('dash_', '');
  const cfg = await getDashboardConfig(client, interaction.guildId!);

  if (action === 'overview') {
    const embed = new EmbedBuilder()
      .setTitle('Overview')
      .setDescription('Current server configuration')
      .addFields(
        { name: 'Staff', value: cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : 'Not set' },
        { name: 'Spawner Team', value: cfg.spawnerRoleId ? `<@&${cfg.spawnerRoleId}>` : 'Not set' },
        { name: 'Ticket Manager', value: cfg.ticketManagerRoleId ? `<@&${cfg.ticketManagerRoleId}>` : 'Not set' },
        { name: 'App Review Channel', value: cfg.appReviewChannelId ? `<#${cfg.appReviewChannelId}>` : 'Not set' },
        { name: 'Ticket Log', value: cfg.ticketLogChannelId ? `<#${cfg.ticketLogChannelId}>` : 'Not set' },
      )
      .setColor(0xff0000);
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  if (action === 'roles' || action === 'staffroles') {
    const row = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_staff').setPlaceholder('Select Staff role').setMinValues(1).setMaxValues(1),
    );
    const row2 = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_spawner').setPlaceholder('Select Spawner Team role').setMinValues(1).setMaxValues(1),
    );
    const row3 = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_ticketmgr').setPlaceholder('Select Ticket Manager role').setMinValues(1).setMaxValues(1),
    );
    await interaction.reply({ content: 'Select roles for this server:', components: [row, row2, row3], ephemeral: true });
    return;
  }

  if (action === 'apps' || action === 'appreview') {
    const row = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_builder_rev').setPlaceholder('Builder reviewer role').setMinValues(1).setMaxValues(1),
    );
    const row2 = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_staff_rev').setPlaceholder('Staff reviewer role').setMinValues(1).setMaxValues(1),
    );
    const row3 = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
      new RoleSelectMenuBuilder().setCustomId('dash_set_partner_rev').setPlaceholder('Partner Manager reviewer role').setMinValues(1).setMaxValues(1),
    );
    const row4 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
      new ChannelSelectMenuBuilder().setCustomId('dash_set_appchannel').setPlaceholder('Application review channel').addChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1),
    );
    await interaction.reply({ content: 'Application review settings:', components: [row, row2, row3, row4], ephemeral: true });
    return;
  }

  if (action === 'logs') {
    const row = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
      new ChannelSelectMenuBuilder().setCustomId('dash_set_ticketlog').setPlaceholder('Ticket log / transcript channel').addChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1),
    );
    await interaction.reply({ content: 'Select the ticket log channel:', components: [row], ephemeral: true });
    return;
  }

  if (action === 'tickets' || action === 'categories') {
    const cats = cfg.ticketCategories || [];
    const embed = new EmbedBuilder()
      .setTitle('Ticket Categories')
      .setDescription(cats.map(c => `**${c.name}** (${c.id})${c.special === 'spawner' ? ' — Spawner Team only' : ''}`).join('\n') || 'None')
      .setColor(0xff0000);
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId('dash_add_category').setLabel('Add Category').setStyle(ButtonStyle.Success),
    );
    await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
    return;
  }

  await interaction.reply({ content: `Section: ${action}`, ephemeral: true });
}

export async function handleDashboardSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  if (!isOwner(interaction.user.id)) return deny(interaction);
  const value = interaction.values[0];
  (interaction as any).customId = `dash_${value}`;
  await handleDashboardButton(interaction as any, client);
}

export async function handleDashboardRoleSelect(interaction: any, client: UltimateClient) {
  if (!isOwner(interaction.user.id)) return deny(interaction);
  const roleId = interaction.values[0];
  const cfg = await getDashboardConfig(client, interaction.guildId!);
  const id = interaction.customId;

  if (id === 'dash_set_staff') cfg.staffRoleId = roleId;
  else if (id === 'dash_set_spawner') cfg.spawnerRoleId = roleId;
  else if (id === 'dash_set_ticketmgr') cfg.ticketManagerRoleId = roleId;
  else if (id === 'dash_set_builder_rev') cfg.builderReviewerRoleId = roleId;
  else if (id === 'dash_set_staff_rev') cfg.staffReviewerRoleId = roleId;
  else if (id === 'dash_set_partner_rev') cfg.partnerReviewerRoleId = roleId;

  await saveDashboardConfig(client, interaction.guildId!, cfg);
  await interaction.reply({ content: `Role updated: <@&${roleId}>`, ephemeral: true });
}

export async function handleDashboardChannelSelect(interaction: any, client: UltimateClient) {
  if (!isOwner(interaction.user.id)) return deny(interaction);
  const channelId = interaction.values[0];
  const cfg = await getDashboardConfig(client, interaction.guildId!);
  const id = interaction.customId;

  if (id === 'dash_set_appchannel') cfg.appReviewChannelId = channelId;
  else if (id === 'dash_set_ticketlog') cfg.ticketLogChannelId = channelId;

  await saveDashboardConfig(client, interaction.guildId!, cfg);
  await interaction.reply({ content: `Channel updated: <#${channelId}>`, ephemeral: true });
}

export async function handleDashboardModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  if (!isOwner(interaction.user.id)) return deny(interaction);
  if (interaction.customId === 'dash_add_category_modal') {
    const name = interaction.fields.getTextInputValue('name');
    const description = interaction.fields.getTextInputValue('description') || '';
    const cfg = await getDashboardConfig(client, interaction.guildId!);
    cfg.ticketCategories = cfg.ticketCategories || [];
    cfg.ticketCategories.push({
      id: name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || `cat${Date.now()}`,
      name,
      description,
    });
    await saveDashboardConfig(client, interaction.guildId!, cfg);
    await interaction.reply({ content: `Category "${name}" added.`, ephemeral: true });
    return;
  }
  await interaction.reply({ content: 'Saved.', ephemeral: true });
}
