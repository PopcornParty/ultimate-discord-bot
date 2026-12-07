import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Run the server setup wizard')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    await interaction.deferReply({ ephemeral: true });

    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { name: interaction.guild?.name },
      create: { id: interaction.guildId!, name: interaction.guild?.name },
    });

    await client.prisma.guildSettings.upsert({
      where: { guildId: interaction.guildId! },
      update: {},
      create: { guildId: interaction.guildId! },
    });

    await interaction.editReply({
      content: `**Setup Wizard Started**\n\n1. Basic guild settings created.\n2. Please use the web dashboard for full configuration: http://localhost:${process.env.DASHBOARD_PORT || 3000}\n3. Recommended: Set up logging channel, ticket category, staff roles via dashboard or future commands.\n\nSetup complete for core features!`,
    });
  },
};
