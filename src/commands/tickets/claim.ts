import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('claim')
    .setDescription('Claim the current ticket channel')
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
      data: { status: 'claimed', claimedBy: interaction.user.id },
    });
    await interaction.reply({ content: `Ticket claimed by ${interaction.user}.` });
  },
};
