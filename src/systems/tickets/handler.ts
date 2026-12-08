import {
  ButtonInteraction,
  StringSelectMenuInteraction,
  ModalSubmitInteraction,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { UltimateClient } from '../../client';
import { isOwner } from '../../constants';
import { getDashboardConfig } from '../dashboard/config';

function ticketControls(ticketId: string) {
  const primary = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket_claim_${ticketId}`).setLabel('Claim').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`ticket_close_${ticketId}`).setLabel('Close').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`ticket_info_${ticketId}`).setLabel('Info').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`ticket_rename_${ticketId}`).setLabel('Rename').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`ticket_add_${ticketId}`).setLabel('Add User').setStyle(ButtonStyle.Success),
  );
  const secondary = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket_remove_${ticketId}`).setLabel('Remove User').setStyle(ButtonStyle.Danger),
  );
  return [primary, secondary];
}

function closedControls(ticketId: string) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket_reopen_${ticketId}`).setLabel('Reopen').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`ticket_delete_${ticketId}`).setLabel('Delete').setStyle(ButtonStyle.Danger),
  );
}

export async function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const categoryId = interaction.values[0];
  const guildId = interaction.guildId!;
  const userId = interaction.user.id;
  const cfg = await getDashboardConfig(client, guildId);
  const category = (cfg.ticketCategories || []).find(c => c.id === categoryId) || { id: categoryId, name: categoryId, description: '' };

  const existing = await client.prisma.ticket.findFirst({
    where: { guildId, userId, type: categoryId, status: { in: ['open', 'claimed'] } },
  });
  if (existing) {
    await interaction.reply({ content: `You already have an open ticket of this type: <#${existing.channelId}>`, ephemeral: true });
    return;
  }

  const guild = interaction.guild!;
  let parentId: string | null = category.categoryChannelId || null;
  if (parentId) {
    const cat = await guild.channels.fetch(parentId).catch(() => null);
    if (!cat || cat.type !== ChannelType.GuildCategory) parentId = null;
  }

  const staffRoleId = category.special === 'spawner' ? cfg.spawnerRoleId : (category.staffRoleId || cfg.staffRoleId || cfg.ticketManagerRoleId);

  const overwrites: any[] = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: userId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: client.user!.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
  ];
  if (staffRoleId) {
    overwrites.push({ id: staffRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
  }

  const channelName = `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: parentId,
    permissionOverwrites: overwrites,
  });

  const ticket = await client.prisma.ticket.create({
    data: { guildId, channelId: channel.id, userId, category: category.name, type: categoryId, status: 'open', staffRoleId },
  });

  const embed = new EmbedBuilder()
    .setTitle(`Ticket: ${category.name}`)
    .setDescription(`${interaction.user} opened a ticket.\n\n**Type:** ${category.name}\n**ID:** ${ticket.id}\n${category.description || ''}`)
    .setColor(0xff0000)
    .setTimestamp();

  const ping = staffRoleId ? `<@&${staffRoleId}>` : '';
  await channel.send({ content: `${interaction.user} ${ping}`, embeds: [embed], components: ticketControls(ticket.id) });
  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });

  if (cfg.ticketLogChannelId) {
    const log = guild.channels.cache.get(cfg.ticketLogChannelId);
    if (log && 'send' in log) {
      await log.send({ content: `Ticket opened by ${interaction.user} — ${category.name} — ${channel}` }).catch(() => {});
    }
  }
}

export async function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient) {
  const parts = interaction.customId.split('_');
  const action = parts[1];
  const ticketId = parts.slice(2).join('_');
  const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    await interaction.reply({ content: 'Ticket not found.', ephemeral: true });
    return;
  }

  const cfg = await getDashboardConfig(client, ticket.guildId);
  const memberRoles = interaction.member && 'roles' in interaction.member ? (interaction.member.roles as any).cache : null;
  const isSpawnerTicket = ticket.type === 'spawner';
  const isStaff = isOwner(interaction.user.id) || Boolean(
    (isSpawnerTicket && cfg.spawnerRoleId && memberRoles?.has(cfg.spawnerRoleId)) ||
    (!isSpawnerTicket && (
      (ticket.staffRoleId && memberRoles?.has(ticket.staffRoleId)) ||
      (cfg.staffRoleId && memberRoles?.has(cfg.staffRoleId)) ||
      (cfg.ticketManagerRoleId && memberRoles?.has(cfg.ticketManagerRoleId))
    ))
  );

  if (action === 'info') {
    const embed = new EmbedBuilder()
      .setTitle('Ticket Info')
      .addFields(
        { name: 'ID', value: ticket.id },
        { name: 'Type', value: ticket.type },
        { name: 'Status', value: ticket.status },
        { name: 'Creator', value: `<@${ticket.userId}>` },
        { name: 'Claimed by', value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'Unclaimed' },
      )
      .setColor(0xff0000);
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  const isCreator = interaction.user.id === ticket.userId;
  const staffOnly = ['claim', 'reopen', 'delete', 'confirmdelete', 'add', 'remove', 'rename'];
  if (staffOnly.includes(action) && !isStaff) {
    await interaction.reply({ content: 'Only configured ticket staff can do that.', ephemeral: true });
    return;
  }
  if (action === 'close' && !isStaff && !isCreator) {
    await interaction.reply({ content: 'Only the ticket creator or ticket staff can close this ticket.', ephemeral: true });
    return;
  }
  if (action === 'close' && ticket.status === 'closed') {
    await interaction.reply({ content: 'This ticket is already closed.', ephemeral: true });
    return;
  }
  if (action === 'reopen' && ticket.status !== 'closed') {
    await interaction.reply({ content: 'This ticket is not closed.', ephemeral: true });
    return;
  }
  if (action === 'claim' && ticket.status === 'closed') {
    await interaction.reply({ content: 'Reopen this ticket before claiming it.', ephemeral: true });
    return;
  }

  if (action === 'claim') {
    if (ticket.claimedBy) {
      await interaction.reply({ content: 'Already claimed.', ephemeral: true });
      return;
    }
    await client.prisma.ticket.update({ where: { id: ticketId }, data: { claimedBy: interaction.user.id, status: 'claimed' } });
    await interaction.reply({ content: `Claimed by ${interaction.user}.` });
    return;
  }

  if (action === 'close') {
    await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'closed', closedAt: new Date(), closedBy: interaction.user.id } });
    const channel = interaction.channel;
    if (channel && 'permissionOverwrites' in channel) {
      await channel.permissionOverwrites.edit(ticket.userId, { SendMessages: false }).catch(() => {});
    }
    await interaction.reply({ content: `Ticket closed by ${interaction.user}. It has not been deleted.`, components: [closedControls(ticketId)] });
    return;
  }

  if (action === 'reopen') {
    await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'open', reopenedBy: interaction.user.id, closedAt: null } });
    const channel = interaction.channel;
    if (channel && 'permissionOverwrites' in channel) {
      await channel.permissionOverwrites.edit(ticket.userId, { SendMessages: true }).catch(() => {});
    }
    await interaction.reply({ content: `Ticket reopened by ${interaction.user}.`, components: ticketControls(ticketId) });
    return;
  }

  if (action === 'delete') {
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(`ticket_confirmdelete_${ticketId}`).setLabel('Confirm Delete').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(`ticket_canceldelete_${ticketId}`).setLabel('Cancel').setStyle(ButtonStyle.Secondary),
    );
    await interaction.reply({ content: 'Are you sure you want to delete this ticket?', components: [row], ephemeral: true });
    return;
  }

  if (action === 'confirmdelete') {
    await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'deleted', deletedBy: interaction.user.id } });
    await interaction.reply({ content: 'Deleting ticket channel...' });
    setTimeout(() => interaction.channel?.delete().catch(() => {}), 2000);
    return;
  }

  if (action === 'canceldelete') {
    await interaction.reply({ content: 'Delete cancelled.', ephemeral: true });
    return;
  }

  if (action === 'rename') {
    const modal = new ModalBuilder().setCustomId(`ticket_rename_${ticketId}`).setTitle('Rename Ticket');
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(
      new TextInputBuilder().setCustomId('name').setLabel('New channel name').setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(90)
    ));
    await interaction.showModal(modal);
    return;
  }

  if (action === 'add' || action === 'remove') {
    const modal = new ModalBuilder()
      .setCustomId(`ticket_user_${action}_${ticketId}`)
      .setTitle(action === 'add' ? 'Add User' : 'Remove User');
    const input = new TextInputBuilder().setCustomId('userid').setLabel('User ID').setStyle(TextInputStyle.Short).setRequired(true);
    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));
    await interaction.showModal(modal);
    return;
  }
}

export async function handleTicketModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  if (interaction.customId.startsWith('ticket_rename_')) {
    const ticketId = interaction.customId.slice('ticket_rename_'.length);
    const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
    const cfg = ticket ? await getDashboardConfig(client, ticket.guildId) : null;
    const memberRoles = interaction.member && 'roles' in interaction.member ? (interaction.member.roles as any).cache : null;
    const allowed = isOwner(interaction.user.id) || Boolean(cfg && ticket && (
      (ticket.type === 'spawner' && cfg.spawnerRoleId && memberRoles?.has(cfg.spawnerRoleId)) ||
      (ticket.type !== 'spawner' && (
        (ticket.staffRoleId && memberRoles?.has(ticket.staffRoleId)) ||
        (cfg.staffRoleId && memberRoles?.has(cfg.staffRoleId)) ||
        (cfg.ticketManagerRoleId && memberRoles?.has(cfg.ticketManagerRoleId))
      ))
    ));
    if (!ticket || !allowed || !interaction.channel || !('setName' in interaction.channel)) {
      await interaction.reply({ content: 'You are not authorised to rename this ticket.', ephemeral: true });
      return;
    }
    const name = interaction.fields.getTextInputValue('name').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').slice(0, 90);
    if (!name) {
      await interaction.reply({ content: 'Enter a valid channel name.', ephemeral: true });
      return;
    }
    await interaction.channel.setName(name);
    await interaction.reply({ content: `Ticket renamed to **${name}**.`, ephemeral: true });
    return;
  }

  if (interaction.customId.startsWith('ticket_user_')) {
    const parts = interaction.customId.split('_');
    const action = parts[2];
    const ticketId = parts.slice(3).join('_');
    const userId = interaction.fields.getTextInputValue('userid').trim();
    const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket || !interaction.channel || !('permissionOverwrites' in interaction.channel)) {
      await interaction.reply({ content: 'Ticket not found.', ephemeral: true });
      return;
    }
    const cfg = await getDashboardConfig(client, ticket.guildId);
    const roles = interaction.member && 'roles' in interaction.member ? (interaction.member.roles as any).cache : null;
    const allowed = isOwner(interaction.user.id) || Boolean(
      (ticket.type === 'spawner' && cfg.spawnerRoleId && roles?.has(cfg.spawnerRoleId)) ||
      (ticket.type !== 'spawner' && (
        (ticket.staffRoleId && roles?.has(ticket.staffRoleId)) ||
        (cfg.staffRoleId && roles?.has(cfg.staffRoleId)) ||
        (cfg.ticketManagerRoleId && roles?.has(cfg.ticketManagerRoleId))
      ))
    );
    if (!allowed) {
      await interaction.reply({ content: 'Only ticket staff can change ticket access.', ephemeral: true });
      return;
    }
    if (!/^\d{17,20}$/.test(userId) || userId === ticket.userId || userId === client.user?.id) {
      await interaction.reply({ content: 'Enter a valid user ID other than the ticket creator or bot.', ephemeral: true });
      return;
    }
    try {
      if (action === 'add') {
        await interaction.channel.permissionOverwrites.edit(userId, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
        await interaction.reply({ content: `Added <@${userId}> to the ticket.` });
      } else {
        await interaction.channel.permissionOverwrites.delete(userId);
        await interaction.reply({ content: `Removed <@${userId}> from the ticket.` });
      }
    } catch {
      await interaction.reply({ content: 'Could not update that user’s ticket permissions. Check the ID and bot permissions.', ephemeral: true });
    }
    return;
  }
  await interaction.reply({ content: 'Ticket modal received.', ephemeral: true });
}
