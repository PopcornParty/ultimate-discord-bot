import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';
import { pickGiveawayWinners, parseGiveawayData } from '../../systems/giveaways/data';

export default {
  data: new SlashCommandBuilder().setName('end').setDescription('End a giveaway early').addStringOption(o => o.setName('message_id').setDescription('Giveaway message ID').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const id = interaction.options.getString('message_id', true);
    const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId: id, guildId: interaction.guildId! } });
    if (!giveaway) return interaction.reply({ content: 'I could not find that giveaway in this server.', ephemeral: true });
    if (giveaway.ended) return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });
    const channel = await interaction.guild!.channels.fetch(giveaway.channelId);
    if (!channel?.isTextBased() || !('messages' in channel) || !('send' in channel)) return interaction.reply({ content: 'The giveaway channel is unavailable.', ephemeral: true });
    const message = await (channel as TextChannel).messages.fetch(giveaway.messageId).catch(() => null);
    if (!message) return interaction.reply({ content: 'The giveaway message could not be found.', ephemeral: true });

    const data = parseGiveawayData(giveaway.entries);
    const winners = pickGiveawayWinners(giveaway.entries, giveaway.winners);
    const updated = await client.prisma.giveaway.updateMany({
      where: { id: giveaway.id, ended: false },
      data: { ended: true },
    });
    if (!updated.count) return interaction.reply({ content: 'That giveaway has already ended.', ephemeral: true });

    const winnerText = winners.length ? winners.map(u => '<@' + u + '>').join(', ') : 'No valid entries';
    const embed = EmbedBuilder.from(message.embeds[0] ?? new EmbedBuilder())
      .setTitle('🎉 Giveaway ended')
      .setDescription('**Prize:** ' + giveaway.prize + '\\n**Entries:** ' + data.entrants.length + '\\n**Winners:** ' + winnerText)
      .setColor(0x808080);
    try {
      await message.edit({ embeds: [embed], components: [] });
      await (channel as TextChannel).send({
        content: winners.length
          ? '🎉 **Giveaway ended!** Winner(s) of **' + giveaway.prize + '**: ' + winnerText
          : '🎉 **Giveaway ended!** **' + giveaway.prize + '** had no valid entries, so there is no winner.',
        allowedMentions: { users: winners },
      });
    } catch (error) {
      // Do not leave a giveaway marked ended if Discord failed to publish its result.
      await client.prisma.giveaway.updateMany({
        where: { id: giveaway.id, ended: true },
        data: { ended: false },
      }).catch(rollbackError => console.error('Could not reopen giveaway for retry:', rollbackError));
      throw error;
    }
    await interaction.reply({ content: winners.length ? 'Giveaway ended. Winner(s): ' + winnerText : 'Giveaway ended with no entries.', ephemeral: true });
  },
};
