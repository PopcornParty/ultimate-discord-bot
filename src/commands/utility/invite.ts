import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('invite')
    .setDescription('Create an invite to this channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.CreateInstantInvite),
  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.channel || !('createInvite' in interaction.channel)) {
      await interaction.reply({ content: 'Cannot create invite here.', ephemeral: true });
      return;
    }
    const invite = await (interaction.channel as any).createInvite({ maxAge: 3600, maxUses: 0 });
    await interaction.reply({ content: `Invite: ${invite.url}` });
  },
};
