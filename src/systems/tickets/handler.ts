import { ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction, ChannelType, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { UltimateClient } from '../../client';

async function createTicket(interaction: ButtonInteraction | StringSelectMenuInteraction, client: UltimateClient, category: string, categoryId?: string, categoryStaffRoleIds: string[] = []) {
  const guildId = interaction.guildId!; const userId = interaction.user.id; const settings = await client.prisma.guildSettings.findUnique({ where: { guildId } });
  const openTickets = await client.prisma.ticket.count({ where: { guildId, userId, status: { in: ['open','claimed'] } } });
  if (openTickets >= (settings?.maxTicketsPerUser || 3)) return interaction.reply({ content: `You already have ${openTickets} open tickets. Close one before opening another.`, ephemeral: true });
  const guild = interaction.guild!; const guildRecord = await client.prisma.guild.findUnique({ where: { id: guildId } });
  let parentId: string | null = null; const requestedParent = categoryId || guildRecord?.ticketCategoryId; if (requestedParent) { const cat = await guild.channels.fetch(requestedParent).catch(() => null); if (cat?.type === ChannelType.GuildCategory) parentId = cat.id; }
  let hierarchy: Array<{ roleId: string }> = [];
  try { hierarchy = JSON.parse(settings?.staffHierarchy || '[]'); } catch {}
  const staffIds = [...new Set([settings?.staffRoleId, settings?.highStaffRoleId, ...hierarchy.map(rank => rank.roleId), ...categoryStaffRoleIds].filter(Boolean) as string[])];
  const overwrites: any[] = [{ id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] }, { id: userId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }, { id: client.user!.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }, ...staffIds.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }))];
  const channel = await guild.channels.create({ name: `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12)}-${Date.now().toString().slice(-4)}`, type: ChannelType.GuildText, parent: parentId, permissionOverwrites: overwrites });
  let ticket;
  try { ticket = await client.prisma.ticket.create({ data: { guildId, channelId: channel.id, userId, category, status: 'open' } }); } catch (error) { await channel.delete().catch(() => {}); throw error; }
  const embed = new EmbedBuilder().setTitle(`Ticket: ${category}`).setDescription(`Welcome ${interaction.user}! Support will be with you shortly.\n\n**Category:** ${category}\n**Ticket ID:** ${ticket.id}`).setColor(0xff0000).setTimestamp();
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId(`ticket_claim_${ticket.id}`).setLabel('Claim').setStyle(ButtonStyle.Primary), new ButtonBuilder().setCustomId(`ticket_close_${ticket.id}`).setLabel('Close').setStyle(ButtonStyle.Danger));
  try { await channel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] }); } catch (error) { await client.prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'closed', closedAt: new Date() } }).catch(() => {}); await channel.delete().catch(() => {}); throw error; }
  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

export async function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) { return createTicket(interaction, client, interaction.values[0]); }
export async function handleTicketOpenButton(interaction: ButtonInteraction, client: UltimateClient) { const [, , panelId, rawIndex] = interaction.customId.split('_'); const panel = await client.prisma.ticketPanel.findUnique({ where: { id: panelId } }); if (!panel || panel.guildId !== interaction.guildId) return interaction.reply({ content: 'This ticket panel is no longer available.', ephemeral: true }); const categories: any[] = JSON.parse(panel.categories || '[]'); const selected = categories[Number(rawIndex)]; if (!selected) return interaction.reply({ content: 'This ticket type is unavailable.', ephemeral: true }); const category = typeof selected === 'string' ? selected : String(selected.label || 'Support'); const categoryId = typeof selected === 'string' ? undefined : selected.categoryId; const roleIds = typeof selected === 'string' || !Array.isArray(selected.staffRoleIds) ? [] : selected.staffRoleIds; return createTicket(interaction, client, category, categoryId, roleIds); }
export async function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient) {
  const [, action, ticketId] = interaction.customId.split('_');
  const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket || ticket.guildId !== interaction.guildId || ticket.channelId !== interaction.channelId) return interaction.reply({ content: 'Ticket not found.', ephemeral: true });
  const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: ticket.guildId } });
  const member = await interaction.guild!.members.fetch(interaction.user.id);
  let hierarchy: Array<{ roleId: string }> = [];
  try { hierarchy = JSON.parse(settings?.staffHierarchy || '[]'); } catch {}
  const staffRoleIds = new Set([settings?.staffRoleId, settings?.highStaffRoleId, ...hierarchy.map(r => r.roleId)].filter(Boolean) as string[]);
  const isStaff = member.roles.cache.some(role => staffRoleIds.has(role.id));
  if (action === 'claim') {
    if (!isStaff) return interaction.reply({ content: 'Only configured staff can claim tickets.', ephemeral: true });
    const claimed = await client.prisma.ticket.updateMany({ where: { id: ticketId, claimedBy: null, status: 'open' }, data: { claimedBy: interaction.user.id, status: 'claimed' } });
    if (!claimed.count) return interaction.reply({ content: 'This ticket is already claimed or closed.', ephemeral: true });
    return interaction.reply({ content: `Ticket claimed by ${interaction.user}.` });
  }
  if (action === 'close') {
    if (interaction.user.id !== ticket.userId && !isStaff) return interaction.reply({ content: 'Only the ticket opener or staff can close this ticket.', ephemeral: true });
    const closed = await client.prisma.ticket.updateMany({ where: { id: ticketId, status: { in: ['open', 'claimed'] } }, data: { status: 'closed', closedAt: new Date() } });
    if (!closed.count) return interaction.reply({ content: 'This ticket is already closed.', ephemeral: true });
    await interaction.reply({ content: 'Ticket closed. This channel will be deleted in 10 seconds.', ephemeral: true });
    setTimeout(() => interaction.channel?.delete().catch(() => {}), 10000);
    return;
  }
  return interaction.reply({ content: 'Unknown ticket action.', ephemeral: true });
}
export async function handleTicketModal(_interaction: ModalSubmitInteraction, _client: UltimateClient) {}
