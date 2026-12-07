import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setxp')
    .setDescription("Set a user's XP")
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(o => o.setName('xp').setDescription('XP amount').setRequired(true).setMinValue(0))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const user = interaction.options.getUser('user', true);
    const xp = interaction.options.getInteger('xp', true);
    const level = Math.floor(Math.sqrt(xp / 100));
    await client.prisma.level.upsert({
      where: { guildId_userId: { guildId: interaction.guildId!, userId: user.id } },
      update: { xp, level },
      create: { guildId: interaction.guildId!, userId: user.id, xp, level },
    });
    await interaction.reply({ content: `Set ${user} to ${xp} XP (level ${level}).` });
  },
};
