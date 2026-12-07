import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('joinroles')
    .setDescription('Set roles automatically given to new members')
    .addStringOption(o => o.setName('roles').setDescription('Comma-separated role IDs').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const rolesStr = interaction.options.getString('roles', true);
    const roleIds = rolesStr.split(',').map(s => s.trim()).filter(Boolean);

    const valid: string[] = [];
    for (const id of roleIds) {
      const role = interaction.guild?.roles.cache.get(id);
      if (role && !role.managed && role.id !== interaction.guildId) valid.push(id);
    }

    await client.prisma.guild.upsert({
      where: { id: interaction.guildId! },
      update: { autoRoles: valid.join(',') },
      create: { id: interaction.guildId!, name: interaction.guild?.name, autoRoles: valid.join(',') },
    });

    await interaction.reply({ content: `Auto roles set: ${valid.length ? valid.map(id => `<@&${id}>`).join(', ') : '(none)'}`, ephemeral: true });
  },
};
