import { ChatInputCommandInteraction, TextChannel } from 'discord.js';
import { UltimateClient } from '../../client';

export async function getStaffConfig(interaction: ChatInputCommandInteraction, client: UltimateClient) {
  const settings = await client.prisma.guildSettings.findUnique({ where: { guildId: interaction.guildId! } });
  const member = await interaction.guild!.members.fetch(interaction.user.id);
  if (!settings?.highStaffRoleId || !member.roles.cache.has(settings.highStaffRoleId)) {
    await interaction.reply({ content: 'Only members with the configured High Staff role can use this command.', ephemeral: true });
    return null;
  }
  return settings;
}
export async function staffLog(interaction: ChatInputCommandInteraction, channelId: string | null, text: string) {
  if (!channelId) return;
  const channel = await interaction.guild!.channels.fetch(channelId).catch(() => null);
  if (channel?.isTextBased()) await (channel as TextChannel).send({ content: text });
}
