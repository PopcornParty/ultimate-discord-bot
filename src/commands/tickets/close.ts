import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('close')
    .setDescription('Close the current ticket')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const ticket = await client.prisma.ticket.findFirst({
      where: { channelId: interaction.channelId!, status: { in: ['open', 'claimed'] } },
    });
    if (!ticket) {
      await interaction.reply({ content: 'This is not an open ticket channel.', ephemeral: true });
      return;
    }
    await client.prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: 'closed', closedAt: new Date() },
    });
    await interaction.reply({ content: 'Ticket closed. Channel will be deleted in 5 seconds.' });
    setTimeout(() => {
      interaction.channel?.delete().catch(() => {});
    }, 5000);
  },
};
