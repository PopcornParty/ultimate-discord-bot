import { ButtonInteraction, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
export declare function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
export declare function handleApplicationReview(interaction: ButtonInteraction, client: UltimateClient): Promise<import("discord.js").InteractionResponse<boolean> | undefined>;
