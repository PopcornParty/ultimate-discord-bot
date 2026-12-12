import { ButtonInteraction, ModalSubmitInteraction, StringSelectMenuInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleApplicationButton(interaction: ButtonInteraction, client: UltimateClient): Promise<void>;
export declare function handleApplicationModal(interaction: ModalSubmitInteraction, client: UltimateClient): Promise<void>;
export declare function handleApplicationSelect(interaction: StringSelectMenuInteraction, client: UltimateClient): Promise<void>;
