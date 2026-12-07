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

export async function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const category = interaction.values[0];
  const guildId = interaction.guildId!;
  const userId = interaction.user.id;

  const settings = await client.prisma.guildSettings.findUnique({ where: { guildId } });
  const openTickets = await client.prisma.ticket.count({
    where: { guildId, userId, status: { in: ['open', 'claimed'] } },
  });

  if (openTickets >= (settings?.maxTicketsPerUser || 3)) {
    await interaction.reply({ content: `You already have ${openTickets} open tickets. Please close some before opening a new one.`, ephemeral: true });
    return;
  }

  const guild = interaction.guild!;
  const guildRecord = await client.prisma.guild.findUnique({ where: { id: guildId } });
  let parentId: string | null = null;
  if (guildRecord?.ticketCategoryId) {
    const cat = await guild.channels.fetch(guildRecord.ticketCategoryId).catch(() => null);
    if (cat && cat.type === ChannelType.GuildCategory) parentId = cat.id;
  }

  const channelName = `ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: parentId,
    permissionOverwrites: [
      {
        id: guild.roles.everyone.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: userId,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory],
      },
      {
        id: client.user!.id,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels],
      },
    ],
  });

  const ticket = await client.prisma.ticket.create({
    data: {
      guildId,
      channelId: channel.id,
      userId,
      category,
      status: 'open',
    },
  });

  const embed = new EmbedBuilder()
    .setTitle(`Ticket: ${category}`)
    .setDescription(`Welcome ${interaction.user}! Support will be with you shortly.\n\n**Category:** ${category}\n**Ticket ID:** ${ticket.id}`)
    .setColor(0xff0000)
    .setTimestamp();

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`ticket_claim_${ticket.id}`).setLabel('Claim').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`ticket_close_${ticket.id}`).setLabel('Close').setStyle(ButtonStyle.Danger),
  );

  await channel.send({ content: `${interaction.user}`, embeds: [embed], components: [row] });

  await interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
}

export async function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient) {
  const [_, action, ticketId] = interaction.customId.split('_');

  const ticket = await client.prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    await interaction.reply({ content: 'Ticket not found.', ephemeral: true });
    return;
  }

  if (action === 'claim') {
    if (ticket.claimedBy) {
      await interaction.reply({ content: 'This ticket is already claimed.', ephemeral: true });
      return;
    }
    await client.prisma.ticket.update({
      where: { id: ticketId },
      data: { claimedBy: interaction.user.id, status: 'claimed' },
    });
    await interaction.reply({ content: `Ticket claimed by ${interaction.user}.` });
  } else if (action === 'close') {
    await client.prisma.ticket.update({
      where: { id: ticketId },
      data: { status: 'closed', closedAt: new Date() },
    });
    const channel = interaction.channel;
    if (channel && 'send' in channel) {
      await channel.send({ content: `Ticket closed by ${interaction.user}. This channel will be deleted in 10 seconds.` });
      setTimeout(() => channel.delete().catch(() => {}), 10000);
    }
    await interaction.reply({ content: 'Ticket closed.', ephemeral: true });
  }
}

export async function handleTicketModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  await interaction.reply({ content: 'Ticket created with your responses.', ephemeral: true });
}
