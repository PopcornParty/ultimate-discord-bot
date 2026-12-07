import { Client, Collection } from 'discord.js';
import { PrismaClient } from '@prisma/client';
export declare class UltimateClient extends Client {
    commands: Collection<string, any>;
    prisma: PrismaClient;
    constructor();
    loadCommands(): Promise<void>;
    loadEvents(): Promise<void>;
    deployCommands(): Promise<void>;
}
export declare const client: UltimateClient;
