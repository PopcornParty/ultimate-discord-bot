import { Events, Interaction, ChatInputCommandInteraction, ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { UltimateClient } from '../client';
import { isOwner } from '../constants';

export default {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction, client: UltimateClient) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) {
        await interaction.reply({ content: 'Command not found.', ephemeral: true });
        return;
      }

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(error);
        const errorMessage = { content: 'There was an error while executing this command!', ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(errorMessage);
        } else {
          await interaction.reply(errorMessage);
        }
      }
    } else if (interaction.isButton()) {
      await handleButton(interaction, client);
    } else if (interaction.isStringSelectMenu()) {
      await handleSelectMenu(interaction, client);
    } else if (interaction.isModalSubmit()) {
      await handleModal(interaction, client);
    }
  },
};

async function handleButton(interaction: ButtonInteraction, client: UltimateClient) {
  const customId = interaction.customId;

  if (customId.startsWith('ticket_')) {
    const { handleTicketButton } = await import('../systems/tickets/handler');
    await handleTicketButton(interaction, client);
    return;
  }

  if (customId.startsWith('app_')) {
    const { handleApplicationButton } = await import('../systems/applications/handler');
    await handleApplicationButton(interaction, client);
    return;
  }

  if (customId.startsWith('role_')) {
    const { handleRoleButton } = await import('../systems/roles/handler');
    await handleRoleButton(interaction, client);
    return;
  }

  if (customId.startsWith('giveaway_')) {
    const { handleGiveawayButton } = await import('../systems/giveaways/handler');
    await handleGiveawayButton(interaction, client);
    return;
  }

  if (customId.startsWith('config_')) {
    await handleConfigButton(interaction, client);
    return;
  }

  await interaction.reply({ content: 'Unknown button interaction.', ephemeral: true });
}

async function handleSelectMenu(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const customId = interaction.customId;

  if (customId.startsWith('ticket_panel_')) {
    const { handleTicketSelect } = await import('../systems/tickets/handler');
    await handleTicketSelect(interaction, client);
    return;
  }

  if (customId.startsWith('role_select_')) {
    const { handleRoleSelect } = await import('../systems/roles/handler');
    await handleRoleSelect(interaction, client);
    return;
  }

  if (customId === 'config_section') {
    await handleConfigSelect(interaction, client);
    return;
  }

  await interaction.reply({ content: 'Unknown select menu interaction.', ephemeral: true });
}

async function handleModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  if (interaction.customId.startsWith('app_modal_')) {
    const { handleApplicationModal } = await import('../systems/applications/handler');
    await handleApplicationModal(interaction, client);
    return;
  }

  if (interaction.customId === 'config_identity_modal') {
    await handleConfigModal(interaction, client);
    return;
  }

  await interaction.reply({ content: 'Unknown modal interaction.', ephemeral: true });
}

async function handleConfigButton(interaction: ButtonInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }

  const action = interaction.customId.replace('config_', '');

  if (action === 'identity') {
    const modal = new ModalBuilder()
      .setCustomId('config_identity_modal')
      .setTitle('Bot Identity');

    const nickInput = new TextInputBuilder()
      .setCustomId('nickname')
      .setLabel('Bot Nickname (blank for default)')
      .setStyle(TextInputStyle.Short)
      .setRequired(false)
      .setMaxLength(32);

    const avatarInput = new TextInputBuilder()
      .setCustomId('avatar_url')
      .setLabel('Avatar URL (https, blank for default)')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(nickInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(avatarInput),
    );

    await interaction.showModal(modal);
    return;
  }

  if (action === 'view') {
    const guild = await client.prisma.guild.findUnique({ where: { id: interaction.guildId! } });
    const embed = new EmbedBuilder()
      .setTitle('Current Settings')
      .setDescription(`Nickname: ${guild?.botNickname || '(default)'}\nAvatar: ${guild?.botAvatarUrl || '(default)'}\nWelcome: ${guild?.welcomeChannelId ? `<#${guild.welcomeChannelId}>` : 'None'}\nMod log: ${guild?.modLogChannelId ? `<#${guild.modLogChannelId}>` : 'None'}`)
      .setColor(0xff0000);
    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  await interaction.reply({ content: `Config section: ${action}`, ephemeral: true });
}

async function handleConfigSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }

  const value = interaction.values[0];

  if (value === 'reset_identity') {
    await client.prisma.guild.update({
      where: { id: interaction.guildId! },
      data: { botNickname: null, botAvatarUrl: null },
    });
    try {
      const me = interaction.guild?.members.me;
      if (me) await me.setNickname(null);
    } catch {}
    await interaction.reply({ content: 'Bot identity reset to default for this server.', ephemeral: true });
    return;
  }

  await interaction.reply({ content: `Selected: ${value}`, ephemeral: true });
}

async function handleConfigModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  if (interaction.customId !== 'config_identity_modal') return;

  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }

  const nickname = interaction.fields.getTextInputValue('nickname') || null;
  const avatarUrl = interaction.fields.getTextInputValue('avatar_url') || null;

  await client.prisma.guild.update({
    where: { id: interaction.guildId! },
    data: { botNickname: nickname, botAvatarUrl: avatarUrl },
  });

  try {
    const me = interaction.guild?.members.me;
    if (me) await me.setNickname(nickname);
  } catch (err) {
    console.error('Failed to set nickname:', err);
  }

  let note = '';
  if (avatarUrl) {
    note = '\nAvatar URL saved. Discord supports guild-specific member avatars where available; this setting is stored per-server and does not change the global bot avatar.';
  }

  await interaction.reply({
    content: `Identity updated for this server.\nNickname: ${nickname || '(default)'}\nAvatar: ${avatarUrl || '(default)'}${note}`,
    ephemeral: true,
  });
}
