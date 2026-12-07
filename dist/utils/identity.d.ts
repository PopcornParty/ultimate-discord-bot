import { GuildMember } from 'discord.js';
import { UltimateClient } from '../client';
export declare function applyGuildIdentity(client: UltimateClient, guildId: string, me: GuildMember | null): Promise<void>;
