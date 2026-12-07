import { Events, GuildMember } from 'discord.js';
import { UltimateClient } from '../client';
declare const _default: {
    name: Events;
    execute(member: GuildMember, client: UltimateClient): Promise<void>;
};
export default _default;
