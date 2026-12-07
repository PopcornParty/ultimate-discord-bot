import { ButtonInteraction } from 'discord.js';
import { UltimateClient } from '../../client';

export async function handleGiveawayButton(interaction: ButtonInteraction, client: UltimateClient) {
  const giveaway = await client.prisma.giveaway.findFirst({
    where: { messageId: interaction.message.id },
  });

  if (!giveaway || giveaway.ended) {
    await interaction.reply({ content: 'This giveaway has ended.', ephemeral: true });
    return;
  }

  let entries: string[] = JSON.parse(giveaway.entries || '[]');
  if (entries.includes(interaction.user.id)) {
    await interaction.reply({ content: 'You have already entered!', ephemeral: true });
    return;
  }

  entries.push(interaction.user.id);
  await client.prisma.giveaway.update({
    where: { id: giveaway.id },
    data: { entries: JSON.stringify(entries) },
  });

  await interaction.reply({ content: `You have entered the giveaway! Total entries: ${entries.length}`, ephemeral: true });
}
