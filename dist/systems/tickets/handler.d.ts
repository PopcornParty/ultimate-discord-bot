import { ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleTicketSelect(interaction: StringSelectMenuInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
export declare function handleTicketOpenButton(interaction: ButtonInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
export declare function handleTicketButton(interaction: ButtonInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
export declare function handleTicketModal(_interaction: ModalSubmitInteraction, _client: UltimateClient): Promise<void>;
