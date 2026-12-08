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
        const msg = { content: 'There was an error while executing this command!', ephemeral: true };
        if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
        else await interaction.reply(msg);
      }
    } else if (interaction.isButton()) {
      await handleButton(interaction, client);
    } else if (interaction.isStringSelectMenu()) {
      await handleSelectMenu(interaction, client);
    } else if (interaction.isRoleSelectMenu() || interaction.isChannelSelectMenu()) {
      const { handleDashboardRoleSelect, handleDashboardChannelSelect } = await import('../systems/dashboard/handler');
      if (interaction.isChannelSelectMenu()) await handleDashboardChannelSelect(interaction, client);
      else await handleDashboardRoleSelect(interaction, client);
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
  if (customId.startsWith('dash_')) {
    const { handleDashboardButton } = await import('../systems/dashboard/handler');
    await handleDashboardButton(interaction, client);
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
  if (customId === 'app_select_panel' || customId.startsWith('app_select_')) {
    const { handleApplicationSelect } = await import('../systems/applications/handler');
    await handleApplicationSelect(interaction, client);
    return;
  }
  if (customId === 'dash_section' || customId.startsWith('dash_set_') || customId === 'dash_form_type' || customId === 'dash_category_staff' || customId.startsWith('dash_form_question_')) {
    const { handleDashboardSelect, handleDashboardRoleSelect, handleDashboardChannelSelect } = await import('../systems/dashboard/handler');
    if (customId.includes('channel')) await handleDashboardChannelSelect(interaction, client);
    else if (customId.startsWith('dash_set_')) await handleDashboardRoleSelect(interaction, client);
    else await handleDashboardSelect(interaction, client);
    return;
  }
  if (customId === 'config_section') {
    await handleConfigSelect(interaction, client);
    return;
  }
  await interaction.reply({ content: 'Unknown select menu.', ephemeral: true });
}

async function handleModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const customId = interaction.customId;
  if (customId.startsWith('ticket_modal_') || customId.startsWith('ticket_user_') || customId.startsWith('ticket_rename_')) {
    const { handleTicketModal } = await import('../systems/tickets/handler');
    await handleTicketModal(interaction, client);
    return;
  }
  if (customId.startsWith('app_modal_') || customId.startsWith('app_info_modal_')) {
    const { handleApplicationModal } = await import('../systems/applications/handler');
    await handleApplicationModal(interaction, client);
    return;
  }
  if (customId.startsWith('dash_')) {
    const { handleDashboardModal } = await import('../systems/dashboard/handler');
    await handleDashboardModal(interaction, client);
    return;
  }
  if (customId === 'config_identity_modal') {
    await handleConfigModal(interaction, client);
    return;
  }
  if (customId === 'config_welcome_modal') {
    await handleWelcomeModal(interaction, client);
    return;
  }
  if (customId === 'config_mod_modal') {
    await handleModModal(interaction, client);
    return;
  }
  await interaction.reply({ content: 'Unknown modal.', ephemeral: true });
}

async function handleConfigButton(interaction: ButtonInteraction, client: UltimateClient) {
  const isBotOwner = isOwner(interaction.user.id);
  if (!isBotOwner && !interaction.memberPermissions?.has('ManageGuild')) {
    await interaction.reply({ content: 'Missing permission.', ephemeral: true });
    return;
  }
  await interaction.reply({ content: 'Use /dashboard for full configuration.', ephemeral: true });
}

async function handleConfigSelect(interaction: StringSelectMenuInteraction, client: UltimateClient) {
  await interaction.reply({ content: 'Use /dashboard for full configuration.', ephemeral: true });
}

async function handleConfigModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  await interaction.reply({ content: 'Use /dashboard for full configuration.', ephemeral: true });
}

async function handleWelcomeModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  await interaction.reply({ content: 'Use /dashboard for full configuration.', ephemeral: true });
}

async function handleModModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  await interaction.reply({ content: 'Use /dashboard for full configuration.', ephemeral: true });
}
