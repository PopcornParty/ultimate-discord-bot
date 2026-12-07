import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('reject')
    .setDescription('Reject an application by ID')
    .addStringOption(o => o.setName('id').setDescription('Application ID').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const id = interaction.options.getString('id', true);
    const app = await client.prisma.application.findFirst({ where: { id, guildId: interaction.guildId! } });
    if (!app) {
      await interaction.reply({ content: 'Application not found.', ephemeral: true });
      return;
    }
    await client.prisma.application.update({ where: { id }, data: { status: 'rejected' } });
    await interaction.reply({ content: `Application \`${id}\` rejected.` });
  },
};
