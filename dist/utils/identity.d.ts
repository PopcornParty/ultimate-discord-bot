import { GuildMember } from 'discord.js';
import { UltimateClient } from '../client';
type IdentityOptions = {
    resetAvatar?: boolean;
};
export declare function applyGuildIdentity(client: UltimateClient, guildId: string, me: GuildMember | null, options?: IdentityOptions): Promise<void>;
export {};
