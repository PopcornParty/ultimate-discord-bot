import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show information about a user')
    .addUserOption(option => option.setName('user').setDescription('User to look up').setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const user = interaction.options.getUser('user') || interaction.user;
    const member = await interaction.guild?.members.fetch(user.id).catch(() => null);

    const embed = new EmbedBuilder()
      .setTitle(user.tag)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        { name: 'ID', value: user.id, inline: true },
        { name: 'Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Joined', value: member ? `<t:${Math.floor(member.joinedTimestamp! / 1000)}:R>` : 'N/A', inline: true },
        { name: 'Roles', value: member ? member.roles.cache.map(r => r.toString()).slice(0, 10).join(' ') || 'None' : 'N/A' },
      )
      .setColor(0xff0000);

    const level = await client.prisma.level.findUnique({
      where: { guildId_userId: { guildId: interaction.guildId!, userId: user.id } },
    });
    if (level) {
      embed.addFields({ name: 'Level', value: `${level.level} (${level.xp} XP)`, inline: true });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
