import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Purge messages in a channel')
    .addIntegerOption(opt => opt.setName('amount').setDescription('Number of messages (1-100)').setRequired(true).setMinValue(1).setMaxValue(100))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction: ChatInputCommandInteraction) {
    const amount = interaction.options.getInteger('amount', true);
    const channel = interaction.channel;
    if (!channel || !('bulkDelete' in channel)) {
      await interaction.reply({ content: 'Cannot purge here.', ephemeral: true });
      return;
    }

    const deleted = await channel.bulkDelete(amount, true);
    await interaction.reply({ content: `Purged ${deleted.size} messages.`, ephemeral: true });
  },
};
