"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
const identity_1 = require("../utils/identity");
exports.default = {
    name: discord_js_1.Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`Logged in as ${client.user?.tag}!`);
        console.log(`Serving ${client.guilds.cache.size} guilds`);
        for (const guild of client.guilds.cache.values()) {
            await client.prisma.guild.upsert({
                where: { id: guild.id },
                create: { id: guild.id, name: guild.name },
                update: { name: guild.name },
            });
            const me = guild.members.me;
            try {
                await (0, identity_1.applyGuildIdentity)(client, guild.id, me);
            }
            catch (error) {
                console.error(`Failed to restore bot identity in ${guild.name}:`, error);
            }
        }
    },
};
//# sourceMappingURL=ready.js.map