"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const discord_js_1 = require("discord.js");
exports.default = {
    data: new discord_js_1.SlashCommandBuilder()
        .setName('botinfo')
        .setDescription('Show bot information'),
    async execute(interaction) {
        const client = interaction.client;
        await interaction.reply({
            content: `**Ultimate Discord Bot**\nServers: ${client.guilds.cache.size}\nUsers: ${client.users.cache.size}\nUptime: ${Math.floor(client.uptime / 60000)} minutes\nPing: ${client.ws.ping}ms`,
        });
    },
};
//# sourceMappingURL=botinfo.js.map