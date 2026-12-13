import { ButtonInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';
import { parseGiveawayData, serializeGiveawayData } from './data';

export async function handleGiveawayButton(interaction: ButtonInteraction, client: UltimateClient) {
  const messageId = interaction.message.id;
  const giveaway = await client.prisma.giveaway.findFirst({ where: { messageId } });
  if (!giveaway) return interaction.reply({ content: 'This giveaway is no longer available.', ephemeral: true });
  if (giveaway.ended || giveaway.endsAt.getTime() <= Date.now()) {
    if (!giveaway.ended) await client.prisma.giveaway.update({ where: { id: giveaway.id }, data: { ended: true } });
    return interaction.reply({ content: 'This giveaway has ended.', ephemeral: true });
  }

  const data = parseGiveawayData(giveaway.entries);
  if (data.entrants.includes(interaction.user.id)) return interaction.reply({ content: 'You have already entered!', ephemeral: true });

  data.entrants.push(interaction.user.id);
  const saved = await client.prisma.giveaway.update({
    where: { id: giveaway.id },
    data: { entries: serializeGiveawayData(data) },
  });

  const currentEmbed = interaction.message.embeds[0];
  if (currentEmbed) {
    const embed = EmbedBuilder.from(currentEmbed);
    const fields = [...embed.toJSON().fields ?? []].filter(field => field.name !== '👥 Entries');
    fields.push({ name: '👥 Entries', value: String(data.entrants.length), inline: true });
    embed.setFields(fields);
    await interaction.message.edit({ embeds: [embed] }).catch(error => {
      console.error('Could not refresh giveaway entry count:', error);
    });
  }

  await interaction.reply({ content: 'You are entered! Good luck 🍀', ephemeral: true });
}
