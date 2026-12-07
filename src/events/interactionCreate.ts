import { Events, Interaction, ChatInputCommandInteraction, ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../client';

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

  await interaction.reply({ content: 'Unknown select menu.', ephemeral: true });
}

async function handleModal(interaction: ModalSubmitInteraction, client: UltimateClient) {
  const customId = interaction.customId;

  if (customId.startsWith('ticket_modal_')) {
    const { handleTicketModal } = await import('../systems/tickets/handler');
    await handleTicketModal(interaction, client);
    return;
  }

  if (customId.startsWith('app_modal_')) {
    const { handleApplicationModal } = await import('../systems/applications/handler');
    await handleApplicationModal(interaction, client);
    return;
  }

  await interaction.reply({ content: 'Unknown modal.', ephemeral: true });
}
