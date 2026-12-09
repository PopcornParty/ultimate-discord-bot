import { ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction, ChannelType, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { UltimateClient } from '../../client';

async function createTicket(interaction: ButtonInteraction | StringSelectMenuInteraction, client: UltimateClient, category: string) {
  const guildId = interaction.guildId!; const userId = interaction.user.id; const settings = await client.prisma.guildSettings.findUnique({ where: { guildId } });
  const openTickets = await client.prisma.ticket.count({ where: { guildId, userId, status: { in: ['open','claimed'] } } });
  if (openTickets >= (settings?.maxTicketsPerUser || 3)) return interaction.reply({ content: `You already have ${openTickets} open tickets. Close one before opening another.`, ephemeral: true });
  const guild = interaction.guild!; const guildRecord = await client.prisma.guild.findUnique({ where: { id: guildId } });
  let parentId: string | null = null; if (guildRecord?.ticketCategoryId) { const cat = await guild.channels.fetch(guildRecord.ticketCategoryId).catch(() => null); if (cat?.type === ChannelType.GuildCategory) parentId = cat.id; }
  const staffIds = [...new Set([settings?.staffRoleId, settings?.highStaffRoleId].filter(Boolean) as string[])];
  const overwrites: any[] = [{ id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] }, { id: userId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }, { id: client.user!.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }, ...staffIds.map(id => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }))];
  const channel = await guild.channels.create({ name: `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12)}-${Date.now().toString().slice(-4)}`, type: ChannelType.GuildText, parent: parentId, permissionOverwrites: overwrites });
  const ticket = await client.prisma.ticket.create({ data: { guildId, channelId: channel.id, userId, category, status: 'open' } });
  const embed = new EmbedBuilder().setTitle(`Ticket: ${category}`).setDescription(`Welcome ${interaction.user}! Support will be with you shortly.\n\n**Category:** ${category}\n**Ticket ID:** ${ticket.id}`).setColor(0xff0000).setTimestamp();
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setCustomId(`ticket_claim_${ticket.id}`).setLabel('Claim').setStyle(ButtonStyle.Primary), new ButtonBuilder().setCustomId(`ticket_close_${ticket.id}`).setLabel('Close').setStyle(ButtonStyle.Danger));
  await channel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] });
  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

export async function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) { return createTicket(interaction, client, interaction.values[0]); }
export async function handleTicketOpenButton(interaction: ButtonInteraction, client: UltimateClient) { const [, , panelId, rawIndex] = interaction.customId.split('_'); const panel = await client.prisma.ticketPanel.findUnique({ where: { id: panelId } }); if (!panel || panel.guildId !== interaction.guildId) return interaction.reply({ content: 'This ticket panel is no longer available.', ephemeral: true }); const categories: string[] = JSON.parse(panel.categories || '[]'); const category = categories[Number(rawIndex)]; if (!category) return interaction.reply({ content: 'This ticket type is unavailable.', ephemeral: true }); return createTicket(interaction, client, category); }
export async function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient) {
  const [, action, ticketId] = interaction.customId.split('_'); const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket || ticket.guildId !== interaction.guildId) return interaction.reply({ content: 'Ticket not found.', ephemeral: true });
  if (action === 'claim') { if (ticket.claimedBy) return interaction.reply({ content: 'This ticket is already claimed.', ephemeral: true }); await client.prisma.ticket.update({ where: { id: ticketId }, data: { claimedBy: interaction.user.id, status: 'claimed' } }); return interaction.reply({ content: `Ticket claimed by ${interaction.user}.` }); }
  if (action === 'close') { await client.prisma.ticket.update({ where: { id: ticketId }, data: { status: 'closed', closedAt: new Date() } }); await interaction.reply({ content: 'Ticket closed. This channel will be deleted in 10 seconds.', ephemeral: true }); setTimeout(() => interaction.channel?.delete().catch(() => {}), 10000); }
}
export async function handleTicketModal(_interaction: ModalSubmitInteraction, _client: UltimateClient) {}
