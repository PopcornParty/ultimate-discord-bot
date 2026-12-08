import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder().setName('reroll').setDescription('Choose a new giveaway winner')
    .addStringOption(o => o.setName('message_id').setDescription('Giveaway message ID').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const id = interaction.options.getString('message_id', true);
    const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId: id, guildId: interaction.guildId! } });
    if (!giveaway || !giveaway.ended) return interaction.reply({ content: 'That ended giveaway could not be found.', ephemeral: true });
    const entries: string[] = JSON.parse(giveaway.entries || '[]');
    if (!entries.length) return interaction.reply({ content: 'There are no entries to reroll.', ephemeral: true });
    const winners = [...entries].sort(() => Math.random() - 0.5).slice(0, Math.min(giveaway.winners, entries.length));
    const channel = await interaction.guild!.channels.fetch(giveaway.channelId);
    if (channel?.isTextBased()) await channel.send({ content: `🔁 **Giveaway reroll — ${giveaway.prize}**\nNew winner(s): ${winners.map(u => '<@' + u + '>').join(', ')}`, allowedMentions: { users: winners } });
    await interaction.reply({ content: `Rerolled successfully: ${winners.map(u => '<@' + u + '>').join(', ')}`, ephemeral: true });
  },
};
