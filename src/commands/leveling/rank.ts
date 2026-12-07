import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { UltimateClient } from '../../client';

export default {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your level and rank')
    .addUserOption(option => option.setName('user').setDescription('User to check').setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
    const user = interaction.options.getUser('user') || interaction.user;
    const level = await client.prisma.level.findUnique({
      where: { guildId_userId: { guildId: interaction.guildId!, userId: user.id } },
    });

    if (!level) {
      await interaction.reply({ content: 'No level data found.', ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(`${user.username}'s Rank`)
      .setDescription(`**Level:** ${level.level}\n**XP:** ${level.xp}\n**Messages:** ${level.messages}`)
      .setThumbnail(user.displayAvatarURL())
      .setColor(0xff0000);

    await interaction.reply({ embeds: [embed] });
  },
};
