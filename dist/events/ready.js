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
            const me = guild.members.me;
            await (0, identity_1.applyGuildIdentity)(client, guild.id, me);
        }
    },
};
//# sourceMappingURL=ready.js.map