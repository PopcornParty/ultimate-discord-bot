import { ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient): Promise<void>;
export declare function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient): Promise<void>;
export declare function handleTicketModal(interaction: ModalSubmitInteraction, client: UltimateClient): Promise<void>;
