import { Events, Interaction, ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { UltimateClient } from '../client';
import { isOwner } from '../constants';

export default {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction, client: UltimateClient) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) {
        await interaction.reply({ content: 'Command not found.', ephemeral: true });
        return;
      }
      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(error);
        const msg = { content: 'There was an error while executing this command!', ephemeral: true };
        if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
        else await interaction.reply(msg);
      }
    } else if (interaction.isButton()) {
      await handleButton(interaction, client);
    } else if (interaction.isStringSelectMenu()) {
      await handleSelectMenu(interaction, client);
    } else if (interaction.isModalSubmit()) {
      await handleModal(interaction, client);
    }
  },
};

async function handleButton(interaction: ButtonInteraction, client: UltimateClient) {
  const customId = interaction.customId;
  if (customId.startsWith('ticket_')) {
    const { handleTicketButton } = await import('../systems/tickets/handler');
    await handleTicketButton(interaction, client);
    return;
  }
  if (customId.startsWith('app_')) {
    const { handleApplicationButton } = await import('../systems/applications/handler');
    await handleApplicationButton(interaction, client);
    return;
  }
  if (customId.startsWith('role_')) {
    const { handleRoleButton } = await import('../systems/roles/handler');
    await handleRoleButton(interaction, client);
    return;
  }
  if (customId.startsWith('giveaway_')) {
    const { handleGiveawayButton } = await import('../systems/giveaways/handler');
    await handleGiveawayButton(interaction, client);
    return;
  }
  if (customId.startsWith('config_')) {
    await handleConfigButton(interaction, client);
    return;
  }
  await interaction.reply({ content: 'Unknown button interaction.', ephemeral: true });
}

async function handleSelectMenu(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const customId = interaction.customId;
  if (customId.startsWith('ticket_panel_')) {
    const { handleTicketSelect } = await import('../systems/tickets/handler');
    await handleTicketSelect(interaction, client);
    return;
  }
  if (customId.startsWith('role_select_')) {
    const { handleRoleSelect } = await import('../systems/roles/handler');
    await handleRoleSelect(interaction, client);
    return;
  }
  if (customId === 'config_section') {
    await handleConfigSelect(interaction, client);
    return;
  }
  await interaction.reply({ content: 'Unknown select menu.', ephemeral: true });
}

async function handleModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const customId = interaction.customId;
  if (customId.startsWith('ticket_modal_')) {
    const { handleTicketModal } = await import('../systems/tickets/handler');
    await handleTicketModal(interaction, client);
    return;
  }
  if (customId.startsWith('app_modal_')) {
    const { handleApplicationModal } = await import('../systems/applications/handler');
    await handleApplicationModal(interaction, client);
    return;
  }
  if (customId === 'config_identity_modal') {
    await handleConfigModal(interaction, client);
    return;
  }
  if (customId === 'config_welcome_modal') {
    await handleWelcomeModal(interaction, client);
    return;
  }
  if (customId === 'config_mod_modal') {
    await handleModModal(interaction, client);
    return;
  }
  if (customId === 'config_tickets_modal') {
    await handleTicketsModal(interaction, client);
    return;
  }
  if (customId === 'config_apps_modal') {
    await handleAppsModal(interaction, client);
    return;
  }
  if (customId === 'config_autoroles_modal') {
    await handleAutoRolesModal(interaction, client);
    return;
  }
  await interaction.reply({ content: 'Unknown modal.', ephemeral: true });
}

async function handleConfigButton(interaction: ButtonInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const action = interaction.customId.replace('config_', '');

  if (action === 'identity') {
    const modal = new ModalBuilder().setCustomId('config_identity_modal').setTitle('Bot Identity');
    const nick = new TextInputBuilder().setCustomId('nickname').setLabel('Bot Nickname (blank for default)').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(32);
    const avatar = new TextInputBuilder().setCustomId('avatar_url').setLabel('Avatar URL (https, blank for default)').setStyle(TextInputStyle.Short).setRequired(false);
    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(nick),
      new ActionRowBuilder<TextInputBuilder>().addComponents(avatar),
    );
    await interaction.showModal(modal);
    return;
  }

  if (action === 'welcome') {
    const modal = new ModalBuilder().setCustomId('config_welcome_modal').setTitle('Welcome Settings');
    const ch = new TextInputBuilder().setCustomId('welcome_channel').setLabel('Welcome Channel ID').setStyle(TextInputStyle.Short).setRequired(false);
    const msg = new TextInputBuilder().setCustomId('welcome_message').setLabel('Welcome Message').setStyle(TextInputStyle.Paragraph).setRequired(false);
    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(ch),
      new ActionRowBuilder<TextInputBuilder>().addComponents(msg),
    );
    await interaction.showModal(modal);
    return;
  }

  if (action === 'moderation') {
    const modal = new ModalBuilder().setCustomId('config_mod_modal').setTitle('Moderation Settings');
    const ch = new TextInputBuilder().setCustomId('modlog_channel').setLabel('Mod Log Channel ID').setStyle(TextInputStyle.Short).setRequired(false);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(ch));
    await interaction.showModal(modal);
    return;
  }

  if (action === 'view') {
    const guild = await client.prisma.guild.findUnique({ where: { id: interaction.guildId! } });
    const embed = new EmbedBuilder()
      .setTitle('Current Settings')
      .setDescription(`Nickname: ${guild?.botNickname || '(default)'}\nAvatar URL: ${guild?.botAvatarUrl || '(default)'}\nWelcome: ${guild?.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'None'}\nMod log: ${guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'None'}\nTicket category: ${guild?.ticketCategoryId || 'None'}\nApp channel: ${guild?.applicationChannelId || 'None'}\nAuto roles: ${guild?.autoRoles || 'None'}`)
      .setColor(0xff0000);
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  await interaction.reply({ content: `Section ${action}.`, ephemeral: true });
}

async function handleConfigSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const value = interaction.values[0];

  if (value === 'reset_identity') {
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { botNickname: null, botAvatarUrl: null },
      create: { id: interaction.guildId!, name: interaction.guild?.name },
    });
    try {
      const me = interaction.guild?.members.me;
      if (me) await me.setNickname(null);
    } catch {}
    await interaction.reply({ content: 'Bot identity reset to default for this server only.', ephemeral: true });
    return;
  }

  if (value === 'tickets') {
    const modal = new ModalBuilder().setCustomId('config_tickets_modal').setTitle('Ticket Settings');
    const cat = new TextInputBuilder().setCustomId('ticket_category').setLabel('Ticket Category ID').setStyle(TextInputStyle.Short).setRequired(false);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(cat));
    await interaction.showModal(modal);
    return;
  }

  if (value === 'applications') {
    const modal = new ModalBuilder().setCustomId('config_apps_modal').setTitle('Application Settings');
    const ch = new TextInputBuilder().setCustomId('app_channel').setLabel('Application Channel ID').setStyle(TextInputStyle.Short).setRequired(false);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(ch));
    await interaction.showModal(modal);
    return;
  }

  if (value === 'autoroles') {
    const modal = new ModalBuilder().setCustomId('config_autoroles_modal').setTitle('Auto Roles');
    const roles = new TextInputBuilder().setCustomId('auto_roles').setLabel('Role IDs (comma-separated)').setStyle(TextInputStyle.Short).setRequired(false);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(roles));
    await interaction.showModal(modal);
    return;
  }

  if (value === 'leveling') {
    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { levelEnabled: true },
      create: { id: interaction.guildId!, name: interaction.guild?.name, levelEnabled: true },
    });
    await interaction.reply({ content: 'Leveling enabled for this server.', ephemeral: true });
    return;
  }

  await interaction.reply({ content: `Section ${value} selected. Configure further on the dashboard.`, ephemeral: true });
}

async function handleConfigModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const nickname = interaction.fields.getTextInputValue('nickname') || null;
  const avatarUrl = interaction.fields.getTextInputValue('avatar_url') || null;

  let validAvatar = avatarUrl;
  if (avatarUrl) {
    try {
      const u = new URL(avatarUrl);
      if (!['http:', 'https:'].includes(u.protocol)) validAvatar = null;
    } catch {
      validAvatar = null;
    }
  }

  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { botNickname: nickname, botAvatarUrl: validAvatar },
    create: { id: interaction.guildId!, name: interaction.guild?.name, botNickname: nickname, botAvatarUrl: validAvatar },
  });

  try {
    const me = interaction.guild?.members.me;
    if (me) await me.setNickname(nickname);
  } catch (err) {
    console.error('Failed to set nickname:', err);
  }

  let note = '';
  if (avatarUrl && !validAvatar) note = '\nAvatar URL was invalid and not saved.';
  else if (validAvatar) note = '\nAvatar URL stored. Discord does not always apply a guild-specific bot avatar from a URL. The global bot avatar is never changed.';

  await interaction.reply({
    content: `Identity updated for this server only.\nNickname: ${nickname || '(default)'}\nAvatar: ${validAvatar || '(default)'}${note}`,
    ephemeral: true,
  });
}

async function handleWelcomeModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const channelId = interaction.fields.getTextInputValue('welcome_channel') || null;
  const message = interaction.fields.getTextInputValue('welcome_message') || null;
  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { welcomeChannelId: channelId },
    create: { id: interaction.guildId!, name: interaction.guild?.name, welcomeChannelId: channelId },
  });
  if (message) {
    await client.prisma.guildSettings.upsert({
      where: { guildId: interaction.guildId! },
      update: { welcomeMessage: message },
      create: { guildId: interaction.guildId!, welcomeMessage: message },
    });
  }
  await interaction.reply({ content: `Welcome settings saved. Channel: ${channelId || '(none)'}`, ephemeral: true });
}

async function handleModModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const channelId = interaction.fields.getTextInputValue('modlog_channel') || null;
  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { modLogChannelId: channelId },
    create: { id: interaction.guildId!, name: interaction.guild?.name, modLogChannelId: channelId },
  });
  await interaction.reply({ content: `Mod log channel set to ${channelId || '(none)'}`, ephemeral: true });
}

async function handleTicketsModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const categoryId = interaction.fields.getTextInputValue('ticket_category') || null;
  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { ticketCategoryId: categoryId },
    create: { id: interaction.guildId!, name: interaction.guild?.name, ticketCategoryId: categoryId },
  });
  await interaction.reply({ content: `Ticket category set to ${categoryId || '(none)'}.`, ephemeral: true });
}

async function handleAppsModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const channelId = interaction.fields.getTextInputValue('app_channel') || null;
  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { applicationChannelId: channelId },
    create: { id: interaction.guildId!, name: interaction.guild?.name, applicationChannelId: channelId },
  });
  await interaction.reply({ content: `Application channel set to ${channelId || '(none)'}.`, ephemeral: true });
}

async function handleAutoRolesModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  const raw = interaction.fields.getTextInputValue('auto_roles') || '';
  const roles = raw.split(',').map(s => s.trim()).filter(Boolean);
  await client.prisma.guild.upsert({
    where: { id: interaction.guildId! },
    update: { autoRoles: JSON.stringify(roles) },
    create: { id: interaction.guildId!, name: interaction.guild?.name, autoRoles: JSON.stringify(roles) },
  });
  await interaction.reply({ content: `Auto roles set: ${roles.length ? roles.join(', ') : '(none)'}.`, ephemeral: true });
}
