import { ButtonInteraction, StringSelectMenuInteraction, ModalSubmitInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleDashboardButton(interaction: ButtonInteraction, client: UltimateClient): Promise<any>;
export declare function handleDashboardSelect(interaction: StringSelectMenuInteraction, client: UltimateClient): Promise<any>;
export declare function handleDashboardRoleSelect(interaction: any, client: UltimateClient): Promise<any>;
export declare function handleDashboardChannelSelect(interaction: any, client: UltimateClient): Promise<any>;
export declare function handleDashboardModal(interaction: ModalSubmitInteraction, client: UltimateClient): Promise<any>;
