import { ButtonInteraction, StringSelectMenuInteraction } from 'discord.js';
import { UltimateClient } from '../../client';
export declare function handleRoleButton(interaction: ButtonInteraction, client: UltimateClient): Promise<void>;
export declare function handleRoleSelect(interaction: StringSelectMenuInteraction, client: UltimateClient): Promise<void>;
